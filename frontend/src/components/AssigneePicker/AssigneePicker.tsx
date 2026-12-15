import { useState, useEffect } from 'react';
import { useGetContactsQuery } from '@indy-kitty/shared';
import { UserAvatar } from '../UserAvatar';
import type { User } from '@indy-kitty/shared';
import styles from './AssigneePicker.module.css';

interface AssigneePickerProps {
  selectedUserIds: string[];
  currentUser: User | null;
  onChange: (userIds: string[]) => void;
  label?: string;
}

export const AssigneePicker = ({
  selectedUserIds,
  currentUser,
  onChange,
  label = "Who's it for?",
}: AssigneePickerProps) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const { data: contactsData } = useGetContactsQuery();

  const contacts = contactsData?.contacts || [];

  // Build a map of all users (current user + contacts)
  const allUsers = new Map<string, User>();
  if (currentUser) {
    allUsers.set(currentUser._id, currentUser);
  }
  contacts.forEach((contact) => {
    allUsers.set(contact._id, contact);
  });

  // Get selected users
  const selectedUsers = selectedUserIds
    .map((id) => allUsers.get(id))
    .filter((user): user is User => user !== undefined);

  // Search contacts based on query
  const searchResults = searchQuery.trim().length > 0
    ? contacts.filter((contact) =>
        contact.name.toLowerCase().includes(searchQuery.toLowerCase())
      ).slice(0, 5)
    : [];

  // Reset search when modal closes
  useEffect(() => {
    if (!isModalOpen) {
      setSearchQuery('');
    }
  }, [isModalOpen]);

  const handleAddUser = (userId: string) => {
    if (!selectedUserIds.includes(userId)) {
      onChange([...selectedUserIds, userId]);
    }
    setIsModalOpen(false);
  };

  const handleRemoveUser = (userId: string) => {
    onChange(selectedUserIds.filter((id) => id !== userId));
  };

  return (
    <div className={styles.container}>
      <label className={styles.label}>{label}</label>

      {/* Selected Users List */}
      <div className={styles.selectedUsers}>
        {selectedUsers.length === 0 ? (
          <p className={styles.emptyMessage}>No one assigned</p>
        ) : (
          selectedUsers.map((user) => (
            <div key={user._id} className={styles.userChip}>
              <span className={styles.userName}>
                {user._id === currentUser?._id ? 'Me' : user.name}
              </span>
              {selectedUsers.length > 1 && (
                <button
                  type="button"
                  className={styles.removeButton}
                  onClick={() => handleRemoveUser(user._id)}
                  aria-label={`Remove ${user.name}`}
                >
                  ×
                </button>
              )}
            </div>
          ))
        )}
      </div>

      {/* Add User Button */}
      <button
        type="button"
        className={styles.addButton}
        onClick={() => setIsModalOpen(true)}
      >
        + Add User
      </button>

      {/* Egg-shaped Modal */}
      {isModalOpen && (
        <>
          <div className={styles.overlay} onClick={() => setIsModalOpen(false)} />
          <div className={styles.modal}>
            <button
              type="button"
              className={styles.closeButton}
              onClick={() => setIsModalOpen(false)}
              aria-label="Close"
            >
              ×
            </button>
            <h3 className={styles.modalTitle}>Add User</h3>
            <input
              type="text"
              className={styles.searchInput}
              placeholder="Search contacts..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              autoFocus
            />
            {searchQuery.trim().length > 0 && (
              <div className={styles.searchResults}>
                {searchResults.length === 0 ? (
                  <p className={styles.noResults}>No contacts found</p>
                ) : (
                  searchResults.map((contact) => (
                    <button
                      key={contact._id}
                      type="button"
                      className={`${styles.contactItem} ${
                        selectedUserIds.includes(contact._id) ? styles.selected : ''
                      }`}
                      onClick={() => handleAddUser(contact._id)}
                      disabled={selectedUserIds.includes(contact._id)}
                    >
                      <UserAvatar user={contact} size="small" clickable={false} />
                      <span className={styles.contactName}>{contact.name}</span>
                      {selectedUserIds.includes(contact._id) && (
                        <span className={styles.alreadyAdded}>✓ Added</span>
                      )}
                    </button>
                  ))
                )}
              </div>
            )}
            {searchQuery.trim().length === 0 && (
              <p className={styles.hint}>Start typing to search contacts</p>
            )}
          </div>
        </>
      )}
    </div>
  );
};
