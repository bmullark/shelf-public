import { GuestListPanel } from '../GuestList';
import { SubListsSection } from '../SubLists';
import { useEventOverview } from './EventOverviewContext';

/** Lists inside the event: guest list panel, then shared and private lists as collapsible cards. */
export const EventListsSection = () => {
  const { sections } = useEventOverview();
  if (sections.lists.length === 0) return null;
  const guestLists = sections.lists.filter((l) => l.list.type === 'guests');
  const others = sections.lists.filter((l) => l.list.type !== 'guests');

  return (
    <SubListsSection lists={others}>
      {guestLists.map(({ list }) => <GuestListPanel key={list._id} listId={list._id} />)}
    </SubListsSection>
  );
};
