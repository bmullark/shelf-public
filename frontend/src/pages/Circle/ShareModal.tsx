import { useEffect, useState } from 'react';
import {
  CIRCLE_DETAIL_OPTIONS,
  CIRCLE_SUBJECT_OPTIONS,
  circleCelebrateLabel,
  circleDetailHint,
  topLevelLists,
  useCreateCircleShareMutation,
  useGetContactsQuery,
  useGetGroupsQuery,
  useGetListsQuery,
  type CircleDetail,
  type CircleSubject,
} from '@indy-kitty/shared';
import { Button, Checkbox, ChipGroup, Field, Modal, Select, alertDialog, uiStyles } from '../../components/ui';

interface ShareModalProps {
  open: boolean;
  onClose: () => void;
  /** Open on "A list" with this list picked (from a list's actions). */
  initialList?: string | null;
}

/** Share my day, my week or a list with one contact or group. They're invited and see nothing until they follow. */
export const ShareModal = ({ open, onClose, initialList = null }: ShareModalProps) => {
  const [createShare, { isLoading }] = useCreateCircleShareMutation();
  const { data: listData } = useGetListsQuery(undefined, { skip: !open });
  const { data: contactData } = useGetContactsQuery(undefined, { skip: !open });
  const { data: groupData } = useGetGroupsQuery(undefined, { skip: !open });
  const [subject, setSubject] = useState<CircleSubject>('daily_plan');
  const [list, setList] = useState('');
  const [audience, setAudience] = useState('');
  const [detail, setDetail] = useState<CircleDetail>('progress');
  const [celebrate, setCelebrate] = useState(false);

  useEffect(() => {
    if (!open || !initialList) return;
    setSubject('list');
    setList(initialList);
  }, [open, initialList]);

  const lists = topLevelLists(listData?.lists ?? []).filter((l) => !l.archivedAt);
  const groups = groupData?.groups ?? [];
  const contacts = contactData?.contacts ?? [];
  const ready = Boolean(audience) && (subject !== 'list' || Boolean(list));

  const share = async () => {
    const [kind, id] = audience.split(':');
    try {
      await createShare({
        audience: kind === 'group' ? { group: id } : { user: id },
        subject,
        detail,
        celebrate,
        ...(subject === 'list' ? { list } : {}),
      }).unwrap();
      setAudience('');
      onClose();
      alertDialog('Invitation sent', 'They’ll see it once they follow.');
    } catch {
      alertDialog('Couldn’t share', 'Please try again.');
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Share with my circle"
      footer={
        <Button disabled={!ready} loading={isLoading} onClick={share}>
          Share
        </Button>
      }
    >
      <ChipGroup label="What to share" options={CIRCLE_SUBJECT_OPTIONS} value={subject} onChange={setSubject} />
      {subject === 'list' && (
        <Field label="List">
          {(control) => (
            <Select {...control} value={list} onChange={(e) => setList(e.target.value)}>
              <option value="">Choose a list…</option>
              {lists.map((l) => (
                <option key={l._id} value={l._id}>
                  {l.name}
                </option>
              ))}
            </Select>
          )}
        </Field>
      )}
      <Field label="With" hint={!groups.length && !contacts.length ? 'Add a contact or a group in People first.' : undefined}>
        {(control) => (
          <Select {...control} value={audience} onChange={(e) => setAudience(e.target.value)}>
            <option value="">Choose a group or contact…</option>
            {groups.length > 0 && (
              <optgroup label="Groups">
                {groups.map((g) => (
                  <option key={g._id} value={`group:${g._id}`}>
                    {g.name}
                  </option>
                ))}
              </optgroup>
            )}
            {contacts.length > 0 && (
              <optgroup label="Contacts">
                {contacts.map((c) => (
                  <option key={c._id} value={`user:${c._id}`}>
                    {c.name}
                  </option>
                ))}
              </optgroup>
            )}
          </Select>
        )}
      </Field>
      <ChipGroup label="How much they see" options={CIRCLE_DETAIL_OPTIONS} value={detail} onChange={setDetail} />
      <p className={uiStyles.muted}>{circleDetailHint(subject, detail)}</p>
      <Checkbox label={circleCelebrateLabel(subject)} checked={celebrate} onChange={(e) => setCelebrate(e.target.checked)} />
    </Modal>
  );
};
