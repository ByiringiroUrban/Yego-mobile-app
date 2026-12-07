import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { PhoneOff, Send } from 'lucide-react-native';
import { colors, fontFamily, gradients, palette, radius, spacing } from '@/constants/theme';
import { AppText } from '@/components/ui/AppText';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { BottomSheet } from '@/components/ui/BottomSheet';

interface Props {
  visible: boolean;
  mode: 'call' | 'chat';
  name: string;
  initials: string;
  color?: string;
  onClose: () => void;
}

const QUICK_REPLIES = [
  "I'm at the pickup point",
  'Please wait 2 minutes',
  'I am in the white car',
  'Thank you!',
];

interface ChatMessage {
  id: string;
  from: 'me' | 'them';
  text: string;
}

const INITIAL_MESSAGES: ChatMessage[] = [
  { id: 'm1', from: 'them', text: 'Hello! I am on my way to your pickup point.' },
];

/**
 * Simulated call and chat. Nothing leaves the device — the point is to give the
 * flow a complete, believable contact surface.
 */
export function ContactSheet({ visible, mode, name, initials, color = colors.primary, onClose }: Props) {
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
  const [draft, setDraft] = useState('');

  const send = (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    setMessages((current) => [...current, { id: `m${current.length + 1}_${Date.now()}`, from: 'me', text: clean }]);
    setDraft('');
    setTimeout(() => {
      setMessages((current) => [
        ...current,
        { id: `r${current.length + 1}_${Date.now()}`, from: 'them', text: 'Got it, see you shortly.' },
      ]);
    }, 1200);
  };

  if (mode === 'call') {
    return (
      <BottomSheet visible={visible} onClose={onClose} showClose={false}>
        <View style={styles.callBody}>
          <View style={styles.avatarPulse}>
            <Avatar initials={initials} color={color} size={84} />
          </View>
          <AppText variant="h2">{name}</AppText>
          <AppText variant="body" color={colors.textMuted}>
            Calling…
          </AppText>
          <View style={styles.simulatedPill}>
            <AppText variant="caption" color={colors.textMuted}>
              Simulated call · no audio is connected
            </AppText>
          </View>
          <Button
            label="End call"
            variant="danger"
            icon={PhoneOff}
            onPress={onClose}
            style={styles.endCall}
          />
        </View>
      </BottomSheet>
    );
  }

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={`Chat with ${name.split(' ')[0]}`}
      subtitle="Messages are simulated for this preview"
    >
      <ScrollView style={styles.messages} contentContainerStyle={styles.messagesContent}>
        {messages.map((message) => {
          const mine = message.from === 'me';
          return (
            <View key={message.id} style={[styles.bubble, mine ? styles.bubbleMine : styles.bubbleTheirs]}>
              <AppText variant="body" color={mine ? colors.textOnPrimary : colors.text}>
                {message.text}
              </AppText>
            </View>
          );
        })}
      </ScrollView>

      <View style={styles.quickRow}>
        {QUICK_REPLIES.slice(0, 3).map((reply) => (
          <Pressable key={reply} onPress={() => send(reply)} style={styles.quickChip}>
            <AppText variant="caption" color={colors.primaryDark} numberOfLines={1}>
              {reply}
            </AppText>
          </Pressable>
        ))}
      </View>

      <View style={styles.inputRow}>
        <TextInput
          value={draft}
          onChangeText={setDraft}
          placeholder="Write a message"
          placeholderTextColor={colors.textFaint}
          style={styles.input}
          returnKeyType="send"
          onSubmitEditing={() => send(draft)}
        />
        <Pressable onPress={() => send(draft)} style={styles.sendButton} accessibilityLabel="Send message">
          <Send size={17} color={colors.textOnPrimary} strokeWidth={2.2} />
        </Pressable>
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  callBody: {
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.xl,
  },
  avatarPulse: {
    marginBottom: spacing.md,
    padding: 10,
    borderRadius: radius.full,
    backgroundColor: palette.emerald100,
  },
  simulatedPill: {
    marginTop: spacing.sm,
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.full,
  },
  endCall: {
    marginTop: spacing.xl,
    paddingHorizontal: spacing.xxxl,
  },
  messages: {
    maxHeight: 240,
  },
  messagesContent: {
    gap: spacing.sm,
    paddingVertical: spacing.sm,
  },
  bubble: {
    maxWidth: '82%',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 1,
    borderRadius: radius.lg,
  },
  bubbleMine: {
    alignSelf: 'flex-end',
    backgroundColor: colors.primary,
    borderBottomRightRadius: radius.xs,
  },
  bubbleTheirs: {
    alignSelf: 'flex-start',
    backgroundColor: colors.surfaceMuted,
    borderBottomLeftRadius: radius.xs,
  },
  quickRow: {
    flexDirection: 'row',
    gap: spacing.xs,
    marginTop: spacing.md,
    flexWrap: 'wrap',
  },
  quickChip: {
    backgroundColor: colors.primaryFaint,
    borderRadius: radius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    maxWidth: 190,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.md,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.full,
    paddingLeft: spacing.lg,
    paddingRight: 4,
    paddingVertical: 4,
  },
  input: {
    flex: 1,
    fontFamily: fontFamily.medium,
    fontSize: 14,
    color: colors.text,
    paddingVertical: spacing.sm,
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
