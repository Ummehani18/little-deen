import { createElement, type FormEvent, type PropsWithChildren } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

type FormContainerProps = PropsWithChildren<{
  onSubmit: () => void;
}>;

export function FormContainer({ children, onSubmit }: FormContainerProps) {
  if (Platform.OS === 'web') {
    return createElement(
      'form',
      {
        noValidate: true,
        onSubmit: (event: FormEvent<HTMLFormElement>) => {
          event.preventDefault();
          onSubmit();
        },
        style: { display: 'flex', flexDirection: 'column', gap: 16, width: '100%' },
      },
      children,
    );
  }

  return <View style={styles.container}>{children}</View>;
}

const styles = StyleSheet.create({
  container: {
    gap: 16,
  },
});
