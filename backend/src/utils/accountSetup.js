const User = require('../models/User');
const List = require('../models/List');
const { generateTokens } = require('../middleware/auth');
const { getRandomListColor } = require('../config/listColors');

const MAX_SESSIONS = 10;

/** Issue tokens and record the refresh token as an active session (newest 10 kept). */
async function issueSession(user, clientType) {
  const { accessToken, refreshToken } = generateTokens(user._id, clientType);
  user.refreshTokens = [...(user.refreshTokens || []), refreshToken].slice(-MAX_SESSIONS);
  await user.save();
  return { accessToken, refreshToken };
}

const defaultList = (owner, name, type, settings) =>
  List.create({
    name,
    type,
    color: getRandomListColor(),
    owner,
    members: [owner],
    admins: [owner],
    isDefault: true,
    settings,
  });

/**
 * Create a user with their default "To Do" and pinned "Messages" lists and a first
 * session. Shared by normal signup and coach signup.
 */
async function createAccount({ name, email, password, phone, role = 'member' }, clientType) {
  const user = new User({ name, email, password, phone, role, onboarding: { pending: true } });
  const { accessToken, refreshToken } = generateTokens(user._id, clientType);
  user.refreshTokens = [refreshToken];
  await user.save();

  const todoList = await defaultList(user._id, 'To Do', 'standard', {
    allowMemberAdd: false,
    autoResetOnComplete: false,
    trackHistory: false,
  });
  const messagesList = await defaultList(user._id, 'Messages', 'shopping', {
    allowMemberAdd: true,
    autoResetOnComplete: false,
    trackHistory: true,
  });

  user.defaultTodoList = todoList._id;
  user.defaultShoppingList = messagesList._id;
  user.lists.push(todoList._id, messagesList._id);
  user.pinnedLists.push(messagesList._id);
  await user.save();

  return { user, accessToken, refreshToken };
}

module.exports = { createAccount, issueSession };
