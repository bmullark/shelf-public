import { fireEvent, render, screen } from '@testing-library/react';
import {
  Badge,
  Button,
  buttonClass,
  Checkbox,
  ChipGroup,
  ErrorState,
  Field,
  FilterChips,
  IconButton,
  Input,
  Modal,
} from '.';

describe('Button', () => {
  it('defaults to a non-submitting primary button', () => {
    render(<Button>Save</Button>);
    const b = screen.getByRole('button', { name: 'Save' });
    expect(b).toHaveAttribute('type', 'button');
    expect(b.className).toContain('primary');
  });

  it('is disabled and busy while loading', () => {
    const onClick = jest.fn();
    render(
      <Button loading onClick={onClick}>
        Save
      </Button>,
    );
    const b = screen.getByRole('button', { name: 'Save' });
    expect(b).toBeDisabled();
    expect(b).toHaveAttribute('aria-busy', 'true');
  });

  it('buttonClass composes variant, size and width', () => {
    const c = buttonClass({ variant: 'danger', size: 'sm', fullWidth: true });
    expect(c).toMatch(/danger/);
    expect(c).toMatch(/sm/);
    expect(c).toMatch(/fullWidth/);
  });

  it('IconButton is named by its label', () => {
    render(<IconButton label="Delete">x</IconButton>);
    expect(screen.getByRole('button', { name: 'Delete' })).toBeInTheDocument();
  });
});

describe('chips', () => {
  it('ChipGroup marks selected values and reports clicks', () => {
    const onChange = jest.fn();
    render(
      <ChipGroup
        label="Days"
        options={[
          { value: 'mon', label: 'Mon' },
          { value: 'tue', label: 'Tue' },
        ]}
        value={['tue']}
        onChange={onChange}
      />,
    );
    expect(screen.getByRole('button', { name: 'Tue' })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Mon' }));
    expect(onChange).toHaveBeenCalledWith('mon');
  });

  it('FilterChips offers an All option that maps to null', () => {
    const onChange = jest.fn();
    render(<FilterChips label="Type" options={['a']} value="a" onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: 'All' }));
    expect(onChange).toHaveBeenCalledWith(null);
  });

  it('Badge renders its tone', () => {
    render(<Badge tone="danger">Late</Badge>);
    expect(screen.getByText('Late').className).toContain('danger');
  });
});

describe('Field', () => {
  it('labels the control and links the error', () => {
    render(<Field label="Email" error="Required">{(p) => <Input {...p} />}</Field>);
    const input = screen.getByLabelText('Email');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input.getAttribute('aria-describedby')).toBe(screen.getByText('Required').id);
  });

  it('Checkbox is labelled', () => {
    render(<Checkbox label="Remember me" />);
    expect(screen.getByLabelText('Remember me')).toHaveAttribute('type', 'checkbox');
  });
});

describe('Modal', () => {
  it('renders nothing when closed', () => {
    render(
      <Modal open={false} onClose={jest.fn()} title="Hi">
        body
      </Modal>,
    );
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('closes on Escape, the close button and a scrim click', () => {
    const onClose = jest.fn();
    render(
      <Modal open onClose={onClose} title="Edit">
        body
      </Modal>,
    );
    expect(screen.getByRole('dialog', { name: 'Edit' })).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Escape' });
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    fireEvent.mouseDown(screen.getByRole('dialog').parentElement as HTMLElement);
    expect(onClose).toHaveBeenCalledTimes(3);
  });
});

it('ErrorState offers a retry', () => {
  const onRetry = jest.fn();
  render(<ErrorState message="Nope" onRetry={onRetry} />);
  expect(screen.getByRole('alert')).toHaveTextContent('Nope');
  fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
  expect(onRetry).toHaveBeenCalled();
});
