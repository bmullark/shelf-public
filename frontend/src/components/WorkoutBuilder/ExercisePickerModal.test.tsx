import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ExercisePickerModal } from './ExercisePickerModal';

const mockCreate = jest.fn();
jest.mock('@indy-kitty/shared', () => ({
  ...jest.requireActual('@indy-kitty/shared'),
  useGetExercisesQuery: () => ({ data: { items: [{ _id: 'sq', title: 'Back squat', metadata: {} }] }, isLoading: false }),
  useCreateExerciseMutation: () => [mockCreate, { isLoading: false }],
}));

beforeEach(() => {
  mockCreate.mockReset().mockImplementation(({ title }: { title: string }) => ({ unwrap: () => Promise.resolve({ item: { _id: 'new', title } }) }));
});

describe('ExercisePickerModal', () => {
  it('has New exercise at the top, named from the search, and adds it once created', async () => {
    const onSelect = jest.fn();
    render(<ExercisePickerModal onSelect={onSelect} onClose={jest.fn()} />);
    fireEvent.change(screen.getByPlaceholderText('Search by exercise, equipment, or muscle group'), { target: { value: 'Nordic curl' } });
    expect(screen.getByRole('button', { name: /Create “Nordic curl”/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '+ New exercise' }));
    expect(screen.getByDisplayValue('Nordic curl')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Create & Add' }));
    await waitFor(() => expect(onSelect).toHaveBeenCalledWith({ _id: 'new', title: 'Nordic curl' }));
  });
});
