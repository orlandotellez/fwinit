// Post detail route: loads a single post by id with validation and error states.
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { fetchPost, type Post } from '@/src/features/posts/posts';
import { ScreenWrapper } from '@/src/shared/components/layout/ScreenWrapper';
import { AppBar } from '@/src/shared/components/ui/AppBar';
import { ErrorView } from '@/src/shared/components/ui/ErrorView';
import { Hairline } from '@/src/shared/components/ui/Hairline';
import { Reveal } from '@/src/shared/components/ui/Reveal';
import { Spinner } from '@/src/shared/components/ui/Spinner';
import {
  ApiFailure,
  failureMessage,
  spacing,
  typography,
  usePalette,
  type FailureKind,
} from '@/src/shared/lib';

function parsePostId(raw: string | undefined): number | null {
  if (raw === undefined || !/^[0-9]+$/.test(raw)) return null;
  const value = Number(raw);
  return Number.isSafeInteger(value) && value > 0 ? value : null;
}

export default function PostDetailScreen() {
  const palette = usePalette();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ id?: string }>();
  const postId = parsePostId(typeof params.id === 'string' ? params.id : undefined);
  const [post, setPost] = useState<Post | null>(null);
  const [loading, setLoading] = useState(true);
  const [failure, setFailure] = useState<FailureKind | null>(null);
  const controllerRef = useRef<AbortController | null>(null);
  const mountedRef = useRef(true);

  const requestPost = useCallback(async () => {
    if (postId === null) return;
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    try {
      const next = await fetchPost(postId, { signal: controller.signal });
      if (!mountedRef.current || controller.signal.aborted) return;
      setPost(next);
    } catch (error) {
      if (!mountedRef.current || controller.signal.aborted) return;
      setFailure(error instanceof ApiFailure ? error.kind : 'unknown');
    } finally {
      if (mountedRef.current && !controller.signal.aborted) {
        setLoading(false);
      }
    }
  }, [postId]);

  useEffect(() => {
    mountedRef.current = true;
    if (postId !== null) {
      const controller = new AbortController();
      controllerRef.current = controller;
      fetchPost(postId, { signal: controller.signal })
        .then((next) => {
          if (!mountedRef.current || controller.signal.aborted) return;
          setPost(next);
        })
        .catch((error: unknown) => {
          if (!mountedRef.current || controller.signal.aborted) return;
          setFailure(error instanceof ApiFailure ? error.kind : 'unknown');
        })
        .finally(() => {
          if (!mountedRef.current || controller.signal.aborted) return;
          setLoading(false);
        });
    }
    return () => {
      mountedRef.current = false;
      controllerRef.current?.abort();
    };
  }, [postId]);

  const retry = useCallback(() => {
    setLoading(true);
    setFailure(null);
    void requestPost();
  }, [requestPost]);

  let content: ReactNode;
  if (postId === null) {
    content = (
      <View style={styles.center}>
        <ErrorView message={failureMessage('data')} />
      </View>
    );
  } else if (loading) {
    content = (
      <View style={styles.center}>
        <Spinner />
      </View>
    );
  } else if (failure !== null) {
    content = (
      <View style={styles.center}>
        <ErrorView message={failureMessage(failure)} onRetry={retry} />
      </View>
    );
  } else if (post !== null) {
    content = (
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + spacing.md },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Reveal>
          <Text style={[styles.author, { color: palette.textFaint }]}>
            {`AUTOR #${post.userId}`}
          </Text>
          <Text style={[styles.title, { color: palette.textPrimary }]}>
            {post.title}
          </Text>
          <Hairline style={styles.rule} />
          <Text style={[styles.body, { color: palette.textPrimary }]}>
            {post.body}
          </Text>
        </Reveal>
      </ScrollView>
    );
  } else {
    content = (
      <View style={styles.center}>
        <Spinner />
      </View>
    );
  }

  return (
    <ScreenWrapper noPadding>
      <AppBar title="Detalle de la publicación" showBack />
      {content}
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {
    flex: 1,
  },
  content: {
    padding: spacing.md,
  },
  author: {
    ...typography.sectionLabel,
  },
  title: {
    ...typography.headlineSmall,
    marginTop: spacing.sm,
  },
  rule: {
    marginTop: spacing.lg,
  },
  body: {
    ...typography.bodyLarge,
    marginTop: spacing.lg,
  },
});
