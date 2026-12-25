// Posts tab: fetches the post list with loading, error, empty and pull-to-refresh states.
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useRouter } from 'expo-router';
import {
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { fetchPosts, type Post } from '@/src/features/posts/posts';
import { ScreenWrapper } from '@/src/shared/components/layout/ScreenWrapper';
import { AppBar } from '@/src/shared/components/ui/AppBar';
import { AppCard } from '@/src/shared/components/ui/AppCard';
import { EmptyView } from '@/src/shared/components/ui/EmptyView';
import { ErrorView } from '@/src/shared/components/ui/ErrorView';
import { Spinner } from '@/src/shared/components/ui/Spinner';
import {
  ApiFailure,
  failureMessage,
  spacing,
  typography,
  usePalette,
  type FailureKind,
} from '@/src/shared/lib';

function failureKind(error: unknown): FailureKind {
  return error instanceof ApiFailure ? error.kind : 'unknown';
}

function PostSeparator() {
  return <View style={styles.separator} />;
}

function PostTile({ post, onPress }: { post: Post; onPress: () => void }) {
  const palette = usePalette();

  return (
    <AppCard onPress={onPress} padding={spacing.md}>
      <Text style={[styles.author, { color: palette.textFaint }]}>
        {`AUTOR #${post.userId}`}
      </Text>
      <Text
        numberOfLines={2}
        ellipsizeMode="tail"
        style={[styles.title, { color: palette.textPrimary }]}
      >
        {post.title}
      </Text>
      <Text
        numberOfLines={3}
        ellipsizeMode="tail"
        style={[styles.body, { color: palette.textMuted }]}
      >
        {post.body}
      </Text>
    </AppCard>
  );
}

export default function PostsScreen() {
  const palette = usePalette();
  const router = useRouter();
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [failure, setFailure] = useState<FailureKind | null>(null);
  const controllerRef = useRef<AbortController | null>(null);
  const mountedRef = useRef(true);

  const requestPosts = useCallback(async (mode: 'initial' | 'refresh') => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    try {
      const next = await fetchPosts({ signal: controller.signal });
      if (!mountedRef.current || controller.signal.aborted) return;
      setPosts(next);
    } catch (error) {
      if (!mountedRef.current || controller.signal.aborted) return;
      setFailure(failureKind(error));
    } finally {
      if (mountedRef.current && !controller.signal.aborted) {
        if (mode === 'refresh') {
          setRefreshing(false);
        } else {
          setLoading(false);
        }
      }
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    const controller = new AbortController();
    controllerRef.current = controller;
    fetchPosts({ signal: controller.signal })
      .then((next) => {
        if (!mountedRef.current || controller.signal.aborted) return;
        setPosts(next);
      })
      .catch((error: unknown) => {
        if (!mountedRef.current || controller.signal.aborted) return;
        setFailure(failureKind(error));
      })
      .finally(() => {
        if (!mountedRef.current || controller.signal.aborted) return;
        setLoading(false);
      });
    return () => {
      mountedRef.current = false;
      controllerRef.current?.abort();
    };
  }, []);

  const reload = useCallback(() => {
    setLoading(true);
    setFailure(null);
    void requestPosts('initial');
  }, [requestPosts]);

  const refresh = useCallback(() => {
    setRefreshing(true);
    void requestPosts('refresh');
  }, [requestPosts]);

  let content: ReactNode;
  if (loading) {
    content = (
      <View style={styles.center}>
        <Spinner />
      </View>
    );
  } else if (failure !== null) {
    content = (
      <View style={styles.center}>
        <ErrorView message={failureMessage(failure)} onRetry={reload} />
      </View>
    );
  } else if (posts === null || posts.length === 0) {
    content = (
      <View style={styles.center}>
        <EmptyView
          message="Aún no hay publicaciones para mostrar."
          icon="file-text"
        />
      </View>
    );
  } else {
    content = (
      <FlatList
        data={posts}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
          <PostTile
            post={item}
            onPress={() =>
              router.push({ pathname: '/posts/[id]', params: { id: String(item.id) } })
            }
          />
        )}
        ItemSeparatorComponent={PostSeparator}
        contentContainerStyle={styles.listContent}
        style={styles.list}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refresh}
            tintColor={palette.accent}
            colors={[palette.accent]}
            progressBackgroundColor={palette.bgElevated}
          />
        }
      />
    );
  }

  return (
    <ScreenWrapper noPadding>
      <AppBar title="Publicaciones" />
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
  list: {
    flex: 1,
  },
  listContent: {
    padding: spacing.md,
  },
  separator: {
    height: spacing.sm,
  },
  author: {
    ...typography.sectionLabel,
  },
  title: {
    ...typography.titleMedium,
    marginTop: spacing.xs,
  },
  body: {
    ...typography.bodyMedium,
    marginTop: spacing.sm,
  },
});
