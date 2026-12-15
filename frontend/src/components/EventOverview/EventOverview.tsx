import type { List, NoteCounts, Task } from '@indy-kitty/shared';
import { NotesSection } from '../notes';
import { EventOverviewProvider } from './EventOverviewContext';
import { EventOverviewHeader } from './EventOverviewHeader';
import { RsvpBar } from './RsvpBar';
import { EventListsSection } from './EventListsSection';
import { EventTasksSection } from './EventTasksSection';
import { EventPeopleModal } from './EventPeopleModal';
import { AddToEventModal } from './AddToEventModal';
import { AddPeopleModal } from './AddPeopleModal';
import { NewEventListModal } from './NewEventListModal';
import { QuickTaskModal } from './QuickTaskModal';
import { EditEventModal } from './EditEventModal';
import styles from './EventOverview.module.css';

/** An event list's page: when and who (header), your reply, notes, its lists, build-up and tasks. */
export const EventOverview = ({ event, tasks, noteCounts }: { event: List; tasks: Task[]; noteCounts?: NoteCounts }) => (
  <EventOverviewProvider event={event} tasks={tasks} noteCounts={noteCounts}>
    <div className={styles.page}>
      <EventOverviewHeader />
      <div className={styles.layout}>
        <div className={styles.column}>
          <NotesSection list={event} />
          <EventListsSection />
          <EventTasksSection />
        </div>
        <div className={styles.column}>
          <RsvpBar />
        </div>
      </div>
    </div>
    <AddToEventModal />
    <AddPeopleModal />
    <EventPeopleModal />
    <NewEventListModal />
    <QuickTaskModal />
    <EditEventModal />
  </EventOverviewProvider>
);
