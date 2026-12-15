import { momentLabel, useSendEncouragementMutation, type CircleMoment } from '@indy-kitty/shared';
import { alertDialog } from '../ui';
import { CheerButtons } from './CheerButtons';
import styles from './Circle.module.css';

const firstName = (name: string) => name.split(' ')[0];

/** Celebrations from people you follow ("🎉 Leo finished their day"), each cheerable. */
export const MomentList = ({ moments }: { moments: CircleMoment[] }) => {
  const [send] = useSendEncouragementMutation();
  if (!moments.length) return null;
  return (
    <ul className={styles.moments}>
      {moments.map((moment) => (
        <li key={moment._id} className={styles.moment}>
          <span>
            🎉 {firstName(moment.person.name)} {momentLabel(moment)}
          </span>
          <CheerButtons
            label={`Cheer ${moment.person.name}`}
            selected={moment.myCheer}
            onCheer={(emoji) =>
              send({ to: moment.person._id, kind: 'cheer', day: moment.day, moment: moment._id, emoji })
                .unwrap()
                .catch(() => alertDialog('Couldn’t send', 'Please try again.'))
            }
          />
        </li>
      ))}
    </ul>
  );
};
