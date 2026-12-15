#!/usr/bin/env node
/**
 * supportTicketsList.js
 *
 * Sets up the "Support Tickets" list: every bug report ticket is mirrored there
 * as a task (docs/features/bug-reports.md). The list belongs to an admin, and
 * can sit under a project as a sub-list, e.g. under "Shelf (this app)".
 *
 * Usage (from backend/):
 *   node src/scripts/supportTicketsList.js --email you@example.com --parent "Shelf (this app)"            # dry run
 *   node src/scripts/supportTicketsList.js --email you@example.com --parent "Shelf (this app)" --apply    # write
 *
 * Options: --name (default "Support Tickets"), --parent (a list you own or share; omit for no parent).
 * With --apply it:
 *   1. finds or creates the list (yours, by name),
 *   2. makes it the only list that receives tickets,
 *   3. adds a row on the parent that opens it (once),
 *   4. mirrors every existing ticket into it.
 * Safe to re-run.
 */

require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const List = require('../models/List');
const Task = require('../models/Task');
const Ticket = require('../models/Ticket');
const { syncTicketTask } = require('../utils/ticketTasks');

const arg = (name) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : undefined;
};

async function main() {
  const apply = process.argv.includes('--apply');
  const email = arg('email');
  const name = arg('name') || 'Support Tickets';
  const parentName = arg('parent');
  if (!email) throw new Error('--email is required');

  await mongoose.connect(process.env.MONGODB_URI);
  const user = await User.findOne({ email: email.toLowerCase() }).select('isAdmin');
  if (!user) throw new Error(`No user with email ${email}`);
  if (!user.isAdmin) throw new Error('The Support Tickets list must belong to an admin');

  const mine = { owner: user._id, archivedAt: null };
  const parent = parentName
    ? await List.findOne({ name: parentName, archivedAt: null, $or: [{ owner: user._id }, { members: user._id }] })
    : null;
  if (parentName && !parent) throw new Error(`No list called "${parentName}" that you can access`);

  let list = await List.findOne({ ...mine, name });
  const ticketCount = await Ticket.countDocuments();
  console.log(`${list ? 'Found' : 'Will create'} "${name}"${parent ? ` under "${parent.name}"` : ''}; ${ticketCount} ticket(s) to mirror.`);
  if (!apply) {
    console.log('Dry run. Re-run with --apply to write.');
    return;
  }

  if (!list) list = await List.create({ name, type: 'standard', owner: user._id, color: parent?.color ?? 1 });
  await List.updateMany({ receivesSupportTickets: true, _id: { $ne: list._id } }, { $set: { receivesSupportTickets: false } });
  await List.updateOne({ _id: list._id }, { $set: { receivesSupportTickets: true } });

  if (parent && !(await Task.exists({ list: parent._id, subList: list._id, archivedAt: null }))) {
    await Task.create({ title: name, list: parent._id, owner: user._id, subList: list._id });
    console.log(`Added "${name}" to "${parent.name}".`);
  }

  let mirrored = 0;
  for await (const ticket of Ticket.find().sort({ number: 1 })) {
    if (await syncTicketTask(ticket)) mirrored += 1;
  }
  console.log(`"${name}" now receives tickets (${mirrored} mirrored).`);
}

main()
  .catch((err) => {
    console.error(err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
