import Ionicons from "@expo/vector-icons/Ionicons";
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import { router } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import Animated, {
  cancelAnimation,
  Easing,
  Extrapolation,
  FadeInDown,
  interpolate,
  type SharedValue,
  useAnimatedProps,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Circle } from "react-native-svg";

import { Button } from "@/components/ui";
import { radius, space, useColors } from "@/lib/theme";
import { t, tx, useLanguage } from '@/lib/i18n';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

type Slide = {
  key: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  image: number;
};

const SLIDES: Slide[] = [
  {
    key: "inbox",
    eyebrow: "Unified Inbox",
    title: "Never miss a customer conversation.",
    subtitle:
      "Bring your social DMs, comments, and customer messages into one inbox. Reply faster and win more customers.",
    image: require("../../../assets/images/onboarding-inbox.png"),
  },
  {
    key: "workflows",
    eyebrow: "AI Automations",
    title: "Turn more leads into paying customers.",
    subtitle:
      "Let AI handle follow-ups, automate repetitive tasks, and keep your business moving around the clock.",
    image: require("../../../assets/images/onboarding-automate.png"),
  },
  {
    key: "content",
    eyebrow: "AI Brand Studio",
    title: "Create content that makes your brand stand out.",
    subtitle:
      "Generate stunning graphics, engaging posts, and videos that match your brand in seconds.",
    image: require("../../../assets/images/onboarding-content.png"),
  },
  {
    key: "agentic-chat",
    eyebrow: "Agentic AI Chat",
    title: "Tell AI what you need. Watch it get done in seconds.",
    subtitle:
      "Your AI agent can research, browse the web, create content, execute tasks, and work across your business, all from one conversation.",
    image: require("../../../assets/images/onboarding-agenticchat.png"),
  },
  {
    key: "campaigns",
    eyebrow: "Marketing Campaigns",
    title: "Launch campaigns. Reach more people. Grow faster.",
    subtitle:
      "Plan, schedule, and publish across multiple social platforms from one powerful dashboard.",
    image: require("../../../assets/images/onboarding-campaign.png"),
  },
];

function OnboardingSlide({
  slide,
  index,
  width,
  cardSize,
  scrollX,
}: {
  slide: Slide;
  index: number;
  width: number;
  cardSize: number;
  scrollX: SharedValue<number>;
}) {
  useLanguage();
  const colors = useColors();

  const imageStyle = useAnimatedStyle(() => {
    const input = [(index - 1) * width, index * width, (index + 1) * width];
    return {
      opacity: interpolate(
        scrollX.value,
        input,
        [0.35, 1, 0.35],
        Extrapolation.CLAMP,
      ),
      transform: [
        {
          scale: interpolate(
            scrollX.value,
            input,
            [0.9, 1, 0.9],
            Extrapolation.CLAMP,
          ),
        },
        {
          translateY: interpolate(
            scrollX.value,
            input,
            [14, 0, -14],
            Extrapolation.CLAMP,
          ),
        },
      ],
    };
  });

  const textStyle = useAnimatedStyle(() => {
    const input = [(index - 1) * width, index * width, (index + 1) * width];
    return {
      opacity: interpolate(
        scrollX.value,
        input,
        [0, 1, 0],
        Extrapolation.CLAMP,
      ),
      transform: [
        {
          translateX: interpolate(
            scrollX.value,
            input,
            [36, 0, -36],
            Extrapolation.CLAMP,
          ),
        },
      ],
    };
  });

  return (
    <View style={[styles.slide, { width }]}>
      <Animated.View
        style={[
          styles.imageFrame,
          {
            width: cardSize,
            height: cardSize,
            backgroundColor: colors.surface,
            borderColor: colors.border,
          },
          imageStyle,
        ]}
      >
        <Image
          source={slide.image}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          transition={200}
        />
      </Animated.View>

      <Animated.View style={[styles.copy, textStyle]}>
        <Text style={[styles.eyebrow, { color: colors.primary }]}>
          {slide.eyebrow}
        </Text>
        <Text style={[styles.title, { color: colors.text }]}>
          {tx(slide.title)}
        </Text>
        <Text style={[styles.subtitle, { color: colors.textMuted }]}>
          {tx(slide.subtitle)}
        </Text>
      </Animated.View>
    </View>
  );
}

function PaginationDot({
  index,
  width,
  scrollX,
  onPress,
}: {
  index: number;
  width: number;
  scrollX: SharedValue<number>;
  onPress: () => void;
}) {
  useLanguage();
  const colors = useColors();

  const dotStyle = useAnimatedStyle(() => {
    const input = [(index - 1) * width, index * width, (index + 1) * width];
    return {
      width: interpolate(scrollX.value, input, [6, 22, 6], Extrapolation.CLAMP),
      opacity: interpolate(
        scrollX.value,
        input,
        [0.25, 1, 0.25],
        Extrapolation.CLAMP,
      ),
    };
  });

  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={t('Slide {0}', index + 1)}
    >
      <Animated.View
        style={[styles.dot, { backgroundColor: colors.primary }, dotStyle]}
      />
    </Pressable>
  );
}

const AUTOPLAY_MS = 5500;

/* ── circular progress ring around play/pause ── */
const RING_SIZE = 36;
const RING_STROKE = 2;
const RING_R = (RING_SIZE - RING_STROKE) / 2;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_R;

function PlaybackButton({
  activeIndex,
  paused,
  userPaused,
  onToggle,
}: {
  activeIndex: number;
  paused: boolean;
  userPaused: boolean;
  onToggle: () => void;
}) {
  useLanguage();
  const colors = useColors();
  const progress = useSharedValue(0);
  const prevIndexRef = useRef(activeIndex);

  /* reset on slide change, freeze on pause, and animate 0→1 per slide */
  useEffect(() => {
    const slideChanged = prevIndexRef.current !== activeIndex;
    prevIndexRef.current = activeIndex;

    if (slideChanged) {
      cancelAnimation(progress);
      progress.value = 0;
    }

    if (paused) {
      cancelAnimation(progress);
    } else {
      progress.value = 0;
      progress.value = withTiming(1, {
        duration: AUTOPLAY_MS,
        easing: Easing.linear,
      });
    }
  }, [activeIndex, paused, progress]);

  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: RING_CIRCUMFERENCE * (1 - progress.value),
  }));

  return (
    <Pressable
      onPress={onToggle}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={userPaused ? t('Play slideshow') : t('Pause slideshow')}
      style={styles.playbackWrapper}
    >
      {/* SVG ring */}
      <Svg
        width={RING_SIZE}
        height={RING_SIZE}
        style={styles.ringSvg}
      >
        {/* track (subtle border) */}
        <Circle
          cx={RING_SIZE / 2}
          cy={RING_SIZE / 2}
          r={RING_R}
          stroke={colors.border}
          strokeWidth={RING_STROKE}
          fill="none"
        />
        {/* progress arc */}
        <AnimatedCircle
          cx={RING_SIZE / 2}
          cy={RING_SIZE / 2}
          r={RING_R}
          stroke={colors.primary}
          strokeWidth={RING_STROKE}
          fill="none"
          strokeDasharray={RING_CIRCUMFERENCE}
          animatedProps={animatedProps}
          strokeLinecap="round"
          rotation={-90}
          origin={`${RING_SIZE / 2}, ${RING_SIZE / 2}`}
        />
      </Svg>

      {/* inner button face */}
      <View
        style={[
          styles.playbackButton,
          { backgroundColor: colors.surface },
        ]}
      >
        <Ionicons
          name={userPaused ? "play" : "pause"}
          size={14}
          color={colors.text}
        />
      </View>
    </Pressable>
  );
}

export default function WelcomeScreen() {
  useLanguage();
  const colors = useColors();
  const { width, height } = useWindowDimensions();
  const scrollRef = useRef<Animated.ScrollView>(null);
  const scrollX = useSharedValue(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const [userPaused, setUserPaused] = useState(false);
  const [dragging, setDragging] = useState(false);
  const paused = userPaused || dragging;

  const cardSize = Math.min(
    width - space.page * 2,
    Math.max(220, height * 0.36),
  );

  const onScroll = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollX.value = event.contentOffset.x;
    },
  });

  const goToSlide = useCallback(
    (index: number, haptic = true) => {
      const wrapped = ((index % SLIDES.length) + SLIDES.length) % SLIDES.length;
      scrollRef.current?.scrollTo({ x: wrapped * width, animated: true });
      if (wrapped !== activeIndex) {
        setActiveIndex(wrapped);
        if (haptic) void Haptics.selectionAsync();
      }
    },
    [activeIndex, width],
  );

  useEffect(() => {
    if (paused) return;
    const timer = setTimeout(() => {
      goToSlide(activeIndex + 1, false);
    }, AUTOPLAY_MS);
    return () => clearTimeout(timer);
  }, [activeIndex, paused, goToSlide]);

  const onMomentumScrollEnd = (
    event: NativeSyntheticEvent<NativeScrollEvent>,
  ) => {
    setDragging(false);
    const nextIndex = Math.round(event.nativeEvent.contentOffset.x / width);
    if (nextIndex !== activeIndex) {
      setActiveIndex(nextIndex);
      void Haptics.selectionAsync();
    }
  };

  const togglePlayback = () => {
    setUserPaused((prev) => !prev);
    void Haptics.selectionAsync();
  };

  const isLast = activeIndex === SLIDES.length - 1;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <Animated.View entering={FadeInDown.duration(380)} style={styles.header}>
        <PlaybackButton
          activeIndex={activeIndex}
          paused={paused}
          userPaused={userPaused}
          onToggle={togglePlayback}
        />
        {!isLast ? (
          <Pressable
            onPress={() => router.push("/sign-in")}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={t('Skip to sign in')}
          >
            <Text style={[styles.skip, { color: colors.textMuted }]}>{t('Skip')}</Text>
          </Pressable>
        ) : (
          <View />
        )}
      </Animated.View>

      <Animated.ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={onScroll}
        onScrollBeginDrag={() => setDragging(true)}
        onScrollEndDrag={() => setDragging(false)}
        onMomentumScrollEnd={onMomentumScrollEnd}
        decelerationRate="fast"
        style={styles.pager}
      >
        {SLIDES.map((slide, index) => (
          <OnboardingSlide
            key={slide.key}
            slide={slide}
            index={index}
            width={width}
            cardSize={cardSize}
            scrollX={scrollX}
          />
        ))}
      </Animated.ScrollView>

      <View style={styles.controls}>
        <View style={styles.paginationRow}>
          <View style={styles.dots}>
            {SLIDES.map((slide, index) => (
              <PaginationDot
                key={slide.key}
                index={index}
                width={width}
                scrollX={scrollX}
                onPress={() => goToSlide(index)}
              />
            ))}
          </View>
          {!isLast ? (
            <Pressable
              onPress={() => goToSlide(activeIndex + 1)}
              hitSlop={8}
              style={({ pressed }) => [
                styles.nextPill,
                {
                  backgroundColor: pressed
                    ? colors.surfacePressed
                    : colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <Text style={[styles.nextText, { color: colors.text }]}>
                {t('Next')}
              </Text>
            </Pressable>
          ) : null}
        </View>

        <View style={styles.actions}>
          <Button
            title={t('Create account')}
            onPress={() => router.push("/sign-up")}
          />
          <Button
            title={t('Sign in')}
            variant="secondary"
            onPress={() => router.push("/sign-in")}
          />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: space.page,
    paddingTop: space.sm,
    paddingBottom: space.xs,
  },
  skip: {
    fontSize: 15,
    fontWeight: "500",
  },
  playbackWrapper: {
    width: RING_SIZE,
    height: RING_SIZE,
    alignItems: "center",
    justifyContent: "center",
  },
  ringSvg: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  playbackButton: {
    width: RING_SIZE - RING_STROKE * 2 - 2,
    height: RING_SIZE - RING_STROKE * 2 - 2,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  pager: {
    flex: 1,
  },
  slide: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: space.page,
    gap: space.xl,
  },
  imageFrame: {
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
  },
  copy: {
    alignSelf: "stretch",
    gap: space.sm,
  },
  eyebrow: {
    fontSize: 13,
    fontWeight: "700",
    letterSpacing: 0.6,
    textTransform: "uppercase",
  },
  title: {
    fontSize: 30,
    lineHeight: 36,
    fontWeight: "700",
    letterSpacing: -0.8,
  },
  subtitle: {
    fontSize: 16,
    lineHeight: 23,
  },
  controls: {
    paddingHorizontal: space.page,
    paddingBottom: space.sm,
    gap: space.lg,
  },
  paginationRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 32,
  },
  dots: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  dot: {
    height: 6,
    borderRadius: radius.full,
  },
  nextPill: {
    paddingHorizontal: space.md,
    paddingVertical: 6,
    borderRadius: radius.full,
    borderWidth: StyleSheet.hairlineWidth,
  },
  nextText: {
    fontSize: 13,
    fontWeight: "600",
  },
  actions: {
    gap: space.sm,
  },
});
