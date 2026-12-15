import React from 'react';
import { Text } from 'react-native';
import { act, render, waitFor } from '@testing-library/react-native';
import { parseSelection, ThemeController, THEME_STORAGE_KEY, useThemeController } from './ThemeController';
import { useTheme } from './ThemeProvider';

let controller: ReturnType<typeof useThemeController>;
const Probe = () => {
  controller = useThemeController();
  const theme = useTheme();
  return <Text>{`${theme.meta.id}:${theme.shape.radiusCard}`}</Text>;
};

const memoryStorage = (initial: Record<string, string> = {}) => {
  const data = { ...initial };
  return {
    data,
    get: (k: string) => data[k] ?? null,
    set: (k: string, v: string) => {
      data[k] = v;
    },
    remove: (k: string) => {
      delete data[k];
    },
  };
};

describe('ThemeController', () => {
  it('restores a saved preset and persists changes', async () => {
    const storage = memoryStorage({ [THEME_STORAGE_KEY]: JSON.stringify({ presetId: 'ember' }) });
    const { getByText } = render(
      <ThemeController storage={storage}>
        <Probe />
      </ThemeController>,
    );
    await waitFor(() => getByText('ember:4'));
    act(() => controller.setPreset('daylight'));
    await waitFor(() => getByText('daylight:12'));
    expect(JSON.parse(storage.data[THEME_STORAGE_KEY]).presetId).toBe('daylight');
  });

  it('applies overrides on top of the preset and reset clears them', async () => {
    const { getByText } = render(
      <ThemeController initial={{ presetId: 'graphite', overrides: { shape: { radiusCard: 0 } } }}>
        <Probe />
      </ThemeController>,
    );
    getByText('graphite:0');
    act(() => controller.reset());
    await waitFor(() => getByText('violet:10'));
  });

  it('reports theme changes', () => {
    const onThemeChange = jest.fn();
    render(
      <ThemeController onThemeChange={onThemeChange}>
        <Probe />
      </ThemeController>,
    );
    expect(onThemeChange).toHaveBeenCalledWith(expect.objectContaining({ meta: expect.objectContaining({ id: 'violet' }) }));
  });
});

describe('parseSelection', () => {
  it('rejects junk and normalises unknown presets', () => {
    expect(parseSelection('not json')).toBeNull();
    expect(parseSelection('{}')).toBeNull();
    expect(parseSelection('{"presetId":"gone"}')?.presetId).toBe('violet');
  });
});
