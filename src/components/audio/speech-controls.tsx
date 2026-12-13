import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore } from 'react';
import { AppState, Pressable, StyleSheet, View } from 'react-native';

import { SecondaryButton } from '@/components/design/secondary-button';
import { ThemedText } from '@/components/themed-text';
import { Palette } from '@/constants/theme';
import { speechController, type SpeechLanguage } from '@/services/audio/audio-service';
import { languageLabel } from '@/services/audio/voice-selection';

/**
 * Speech controls for the whole app. They all use the one `speechController`, so only one
 * utterance can play at a time and starting new speech stops the previous speech or recording.
 *
 * Two kinds:
 *  - `SpeechControls`: Read (or "Instructions"), Stop and Replay for one block of text.
 *  - `InstructionsButton`: one stateful button for an activity's instructions.
 *  - `useItemSpeech`: speaks one selectable item when the child taps it, inside the item's own
 *    tap handler. Nothing reads a whole list of options.
 *
 * Displayed text and spoken text are separate. When content supplies an approved spoken form
 * (`spokenText`), that is what the voice reads; the label on screen does not change.
 */

export function useSpeechState() {
  return useSyncExternalStore(speechController.subscribe, speechController.getState, speechController.getState);
}

/**
 * Stops speech that belongs to `isMine` when the control unmounts, when the screen loses focus
 * and when the app goes to the background.
 */
export function useStopOnLeave(isMine: () => boolean) {
  const stopIfMine = useCallback(() => {
    if (isMine()) speechController.stop();
  }, [isMine]);
  useEffect(() => stopIfMine, [stopIfMine]);
  useFocusEffect(useCallback(() => stopIfMine, [stopIfMine]));
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (next) => {
      if (next !== 'active') stopIfMine();
    });
    return () => subscription.remove();
  }, [stopIfMine]);
}

// ---------------------------------------------------------------------------------------------
// One block of text: Read / Stop / Replay
// ---------------------------------------------------------------------------------------------

type SpeechControlsProps = {
  /** The text on screen. Replay reads the same text again. */
  text: string;
  /** An approved spoken form of `text`, if the content provides one. */
  spokenText?: string;
  language: SpeechLanguage;
  /** What is being read, for screen readers. For example "the meaning". */
  label: string;
  /** The Read button's label. "Instructions" on activity screens. */
  readLabel?: string;
  /** Shown above the buttons, for example "System-generated speech". */
  badge?: string;
  /** A note under the buttons, for example the Arabic speech disclaimer. */
  note?: string;
  testID?: string;
};

/**
 * Read, Stop and Replay for one piece of text. Nothing plays until the child taps Read.
 */
export function SpeechControls({
  text,
  spokenText,
  language,
  label,
  readLabel = 'Read',
  badge,
  note,
  testID,
}: SpeechControlsProps) {
  const owner = useId();
  const state = useSpeechState();
  const [hasRead, setHasRead] = useState(false);
  const mine = state.owner === owner;
  const starting = mine && state.status === 'starting';
  const speaking = mine && state.status === 'speaking';
  const message = state.messageOwner === owner ? state.message : null;

  useStopOnLeave(useCallback(() => speechController.getState().owner === owner, [owner]));

  // Extra taps while the voice is being prepared are ignored by the controller, and a tap
  // while speaking starts the same text again from the beginning.
  function read() {
    setHasRead(true);
    void speechController.speak(spokenText ?? text, language, owner);
  }

  const id = testID ?? 'speech';
  const what = `${label} (${languageLabel(language)})`;
  const wide = readLabel.length > 5;

  return (
    <View style={styles.wrapper} testID={id}>
      {badge ? (
        <ThemedText style={styles.badge} testID={`${id}-badge`}>
          {badge}
        </ThemedText>
      ) : null}
      <View style={styles.row}>
        <SecondaryButton
          style={[styles.button, wide && styles.wideButton]}
          labelStyle={styles.buttonLabel}
          disabled={starting || speaking}
          accessibilityLabel={`Read ${what} aloud`}
          onPress={() => void read()}>
          {starting ? `… ${readLabel}` : `▶ ${readLabel}`}
        </SecondaryButton>
        <SecondaryButton
          style={styles.button}
          labelStyle={styles.buttonLabel}
          disabled={!starting && !speaking}
          accessibilityLabel={`Stop reading ${label}`}
          onPress={() => speechController.stop()}>
          ■ Stop
        </SecondaryButton>
        <SecondaryButton
          style={styles.button}
          labelStyle={styles.buttonLabel}
          disabled={!hasRead || starting}
          accessibilityLabel={`Read ${what} again`}
          onPress={() => void read()}>
          ↻ Replay
        </SecondaryButton>
      </View>
      {speaking || starting ? (
        <ThemedText type="small" accessibilityLiveRegion="polite" style={styles.status} testID={`${id}-status`}>
          {speaking ? 'Reading aloud…' : 'Getting the voice ready…'}
        </ThemedText>
      ) : null}
      {message ? (
        <ThemedText type="small" accessibilityRole="alert" style={styles.message} testID={`${id}-message`}>
          {message}
        </ThemedText>
      ) : null}
      {note ? (
        <ThemedText type="small" style={styles.note} testID={`${id}-note`}>
          {note}
        </ThemedText>
      ) : null}
    </View>
  );
}

// ---------------------------------------------------------------------------------------------
// One selectable item at a time
// ---------------------------------------------------------------------------------------------

export type SpeechItem = {
  /** Stable id of the item within the screen. */
  id: string;
  /** The label shown on screen. */
  label: string;
  /** An approved spoken form, if the content provides one. Otherwise the label is read. */
  spokenText?: string;
};

export type ItemSpeech = ReturnType<typeof useItemSpeech>;

/**
 * Speech for a group of selectable items, such as the names in Match the Object. Each item is
 * spoken on its own: tapping a second item stops the first. Replay repeats only the last item.
 */
export function useItemSpeech(language: SpeechLanguage) {
  const group = useId();
  const state = useSpeechState();
  const [last, setLast] = useState<SpeechItem | null>(null);
  const ownerFor = (itemId: string) => `${group}:${itemId}`;
  const active = state.owner?.startsWith(`${group}:`) ? state.owner.slice(group.length + 1) : null;
  const message = state.messageOwner?.startsWith(`${group}:`) ? state.message : null;

  useStopOnLeave(useCallback(() => speechController.getState().owner?.startsWith(`${group}:`) === true, [group]));

  const speak = useCallback(
    async (item: SpeechItem) => {
      setLast(item);
      // speak() stops any current utterance first, so a new item replaces the old one. Taps that
      // arrive while a voice is still being prepared are ignored by the controller.
      await speechController.speak(item.spokenText ?? item.label, language, `${group}:${item.id}`);
    },
    [group, language],
  );

  return {
    language,
    /** The item speaking now, or null. */
    activeId: active,
    status: active ? state.status : ('idle' as const),
    last,
    message,
    speak,
    stop: () => speechController.stop(),
    replay: () => (last ? speak(last) : Promise.resolve()),
    ownerFor,
  };
}

/** A short message for item speech, for example a missing voice. Nothing when all is well. */
export function ItemSpeechMessage({ speech, testID = 'item-speech-message' }: { speech: ItemSpeech; testID?: string }) {
  if (!speech.message) return null;
  return (
    <ThemedText type="small" accessibilityRole="alert" style={styles.message} testID={testID}>
      {speech.message}
    </ThemedText>
  );
}

// ---------------------------------------------------------------------------------------------
// The single Instructions button
// ---------------------------------------------------------------------------------------------

type InstructionsButtonProps = {
  /** The instructions on screen. */
  text: string;
  /** An approved spoken form, if the content provides one. */
  spokenText?: string;
  language?: SpeechLanguage;
  label?: string;
  testID?: string;
};

type InstructionsView = 'idle' | 'starting' | 'playing' | 'paused' | 'completed';

/**
 * One button for an activity's instructions. Its icon follows the real speech state:
 * play (idle), pause bars (playing), play (paused, iOS only) and repeat (finished).
 * Where pausing is not supported, a tap while playing stops and returns to idle. A missing
 * voice or missing speech module returns to idle with a short message. No timers are used:
 * every state comes from the speech engine's own events.
 */
export function InstructionsButton({
  text,
  spokenText,
  language = 'en',
  label = 'Instructions',
  testID = 'tts-instructions',
}: InstructionsButtonProps) {
  const owner = useId();
  const state = useSpeechState();
  const [finished, setFinished] = useState(false);
  const request = useRef(0);
  const mine = state.owner === owner;
  const message = state.messageOwner === owner ? state.message : null;

  useStopOnLeave(useCallback(() => speechController.getState().owner === owner, [owner]));

  const view: InstructionsView = mine
    ? state.status === 'starting'
      ? 'starting'
      : state.status === 'paused'
        ? 'paused'
        : state.status === 'speaking'
          ? 'playing'
          : 'idle'
    : finished
      ? 'completed'
      : 'idle';

  function start() {
    const id = ++request.current;
    setFinished(false);
    void speechController.speak(spokenText ?? text, language, owner).then((result) => {
      // Only the latest request may change the button.
      if (id === request.current) setFinished(result.outcome === 'done');
    });
  }

  function handlePress() {
    if (view === 'idle' || view === 'completed') {
      start();
    } else if (view === 'paused') {
      speechController.resume();
    } else if (view === 'playing' && speechController.canPause()) {
      speechController.pause();
    } else {
      // Playing where pause is not supported, or still getting the voice ready: stop.
      request.current += 1;
      setFinished(false);
      speechController.stop();
    }
  }

  const canPause = speechController.canPause();
  const accessibilityLabel =
    view === 'playing'
      ? canPause
        ? 'Pause the instructions'
        : 'Stop the instructions'
      : view === 'starting'
        ? 'Stop the instructions'
        : view === 'paused'
          ? 'Resume the instructions'
          : view === 'completed'
            ? 'Play the instructions again'
            : 'Play the instructions';
  const icon = view === 'playing' || view === 'starting' ? 'pause' : view === 'completed' ? 'repeat' : 'play';
  const active = view === 'playing' || view === 'starting' || view === 'paused';

  return (
    <View style={styles.instructionsWrap} testID={testID}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityState={{ busy: view === 'starting', selected: active }}
        onPress={handlePress}
        style={({ pressed }) => [styles.instructions, active && styles.instructionsActive, pressed && styles.itemButtonPressed]}
        testID={`${testID}-button`}>
        <View style={[styles.iconCircle, active && styles.iconCircleActive]} testID={`${testID}-icon-${icon}`}>
          {icon === 'pause' ? (
            <View style={styles.pauseBars}>
              <View style={styles.pauseBar} />
              <View style={styles.pauseBar} />
            </View>
          ) : icon === 'repeat' ? (
            <ThemedText aria-hidden style={styles.repeatGlyph}>
              ↻
            </ThemedText>
          ) : (
            <View style={styles.playTriangle} />
          )}
        </View>
        <ThemedText style={styles.instructionsLabel}>{label}</ThemedText>
      </Pressable>
      {view === 'playing' || view === 'starting' || view === 'paused' ? (
        <ThemedText type="small" accessibilityLiveRegion="polite" style={styles.status} testID={`${testID}-status`}>
          {view === 'starting' ? 'Getting the voice ready…' : view === 'paused' ? 'Paused.' : 'Reading the instructions…'}
        </ThemedText>
      ) : null}
      {message ? (
        <ThemedText type="small" accessibilityRole="alert" style={styles.message} testID={`${testID}-message`}>
          {message}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: 6 },
  badge: {
    alignSelf: 'flex-start',
    overflow: 'hidden',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 10,
    backgroundColor: Palette.canvasSecondary,
    color: Palette.textPrimary,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  row: { flexDirection: 'row', gap: 8 },
  button: { flex: 1, minWidth: 0, minHeight: 44, paddingHorizontal: 4, paddingVertical: 8 },
  wideButton: { flex: 1.6 },
  buttonLabel: { fontSize: 14 },
  status: { color: Palette.textSecondary },
  message: { color: Palette.textPrimary, lineHeight: 19 },
  note: { color: Palette.textSecondary, lineHeight: 18 },
  itemButtonPressed: { opacity: 0.85 },
  instructionsWrap: { gap: 6, alignItems: 'flex-start' },
  instructions: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingLeft: 8,
    paddingRight: 18,
    paddingVertical: 6,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: Palette.borderStrong,
    backgroundColor: Palette.canvasSecondary,
  },
  instructionsActive: { borderColor: Palette.brandPrimary, backgroundColor: Palette.surfaceMint },
  iconCircle: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    backgroundColor: Palette.textPrimary,
  },
  iconCircleActive: { backgroundColor: Palette.brandPrimary },
  playTriangle: {
    width: 0,
    height: 0,
    marginLeft: 3,
    borderTopWidth: 7,
    borderBottomWidth: 7,
    borderLeftWidth: 11,
    borderTopColor: 'transparent',
    borderBottomColor: 'transparent',
    borderLeftColor: Palette.textOnBrand,
  },
  pauseBars: { flexDirection: 'row', gap: 4 },
  pauseBar: { width: 4, height: 13, borderRadius: 1.5, backgroundColor: Palette.textOnBrand },
  repeatGlyph: { color: Palette.textOnBrand, fontSize: 18, lineHeight: 22, fontWeight: '900' },
  instructionsLabel: { color: Palette.textPrimary, fontSize: 15, fontWeight: '800' },
});
