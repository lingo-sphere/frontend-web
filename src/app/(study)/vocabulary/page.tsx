// Trang giao diện khám phá và quản lý các bộ thẻ từ vựng LingoSphere.
"use client";

import { VocabularyDeckCard } from "@/features/vocabulary/components/vocabulary.deck.card";
import { VocabularyMyDeckCard } from "@/features/vocabulary/components/vocabulary.my-deck.card";
import { VocabularyTopicMultiSelect } from "@/features/vocabulary/components/vocabulary.topic.multi.select";
import { VocabularyOverviewHub } from "@/features/vocabulary/components/vocabulary.overview.hub";
import { DeckSortFilterBar } from "@/features/vocabulary/components/deck.sort.filter.bar";
import {
  filterAndSortCommunityDecks,
  filterAndSortMyDecks,
  formatDeckCreatedDate,
  isDeckOwnedByUser,
  type CommunityDeckCreatorFilter,
  type DeckDateSortOrder,
  type MyDeckCreatorFilter,
} from "@/features/vocabulary/utils/deck.filter.utils";
import { UpgradeModal } from "@/features/upgrade/components/upgrade.modal";
import { useState, useMemo, useEffect } from "react";
import { useNavigate } from "@/lib/navigation";
import { useLanguage } from "@/hooks/use.language";
import {
  Layers3,
  Globe,
  Users,
  GraduationCap,
  Bookmark,
  Check,
  RotateCcw,
  ArrowRight,
  Sparkles,
  Calendar,
  BookOpen,
  Lock,
  Share2,
  Trash2,
  AlertTriangle,
  Loader2,
  Crown,
} from "lucide-react";

import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/card";
import { Button } from "@/components/button";
import { Modal } from "@/components/modal";
import { Pagination } from "@/components/pagination";
import { useApp } from "@/contexts/app.context";
import { useVocabularyPage } from "@/features/vocabulary/hooks/use.vocabulary.page";
import { vocabularyService } from "@/features/vocabulary/services/vocabulary.service";
import { vocabularyKeys } from "@/features/vocabulary/keys/vocabulary.keys";
import type { Deck } from "@/features/vocabulary/schemas/vocabulary.schema";

export default function VocabularyAppPage() {
  const { t, isVietnamese } = useLanguage();
  const navigate = useNavigate();
  const { showAction } = useApp();

  const {
    publicDecks,
    systemDecks,
    communityDecks,
    myDecks,
    isLoading,
    dataError,
    retryData,
    activeTag,
    setActiveTag,
    activeBand,
    setActiveBand,
    activeTopics,
    setActiveTopics,
    toggleTopic,
    targetBands,
    availableTopics,
    topicMap,
    filteredPacks,
    handleDeckClick,
    handleToggleVisibility,
    handleCopyShareLink,
    currentUser,
    enrolledDeckIdSet,
    savingDeckId,
    handleEnrollCommunityDeck,
    pendingPrivacyDeck,
    confirmSwitchToPrivate,
    cancelSwitchToPrivate,
    savedCount,
    wrongWordsSummary,
    masteryStats,
    dailyGoal,
    setDailyGoal,
    dailyProgress,
    isVipUser,
    ownedDecksCount,
    savedDecksCount,
    ownedDecksLimit,
    savedDecksLimit,
    upgradeModalOpen,
    setUpgradeModalOpen,
  } = useVocabularyPage();

  const queryClient = useQueryClient();
  interface PendingDeleteState {
    deck: Deck;
    saversCount: number;
  }
  const [pendingDeleteDeck, setPendingDeleteDeck] =
    useState<PendingDeleteState | null>(null);
  const [checkingDeleteDeckId, setCheckingDeleteDeckId] = useState<
    string | null
  >(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [myDecksCreatorFilter, setMyDecksCreatorFilter] =
    useState<MyDeckCreatorFilter>("ALL");
  const [myDecksSortOrder, setMyDecksSortOrder] =
    useState<DeckDateSortOrder>("NEWEST");
  const [communityCreatorFilter, setCommunityCreatorFilter] =
    useState<CommunityDeckCreatorFilter>("ALL");
  const [communitySortOrder, setCommunitySortOrder] =
    useState<DeckDateSortOrder>("NEWEST");

  const activeUserId = currentUser?.user_id;

  const myDecksCreatorOptions = useMemo(() => {
    const mineCount = myDecks.filter((d) => isDeckOwnedByUser(d, activeUserId)).length;
    const systemCount = myDecks.filter((d) => d.creator_type === "SYSTEM").length;
    const communityCount = myDecks.filter(
      (d) =>
        !isDeckOwnedByUser(d, activeUserId) &&
        (d.creator_type === "USER" || d.creator_type === "COMMUNITY_ORPHAN"),
    ).length;

    return [
      { value: "ALL" as const, label: isVietnamese ? "Tất cả" : "All", count: myDecks.length },
      { value: "MINE" as const, label: isVietnamese ? "Tôi tạo" : "By me", count: mineCount },
      { value: "COMMUNITY" as const, label: isVietnamese ? "Cộng đồng" : "Community", count: communityCount },
      { value: "SYSTEM" as const, label: isVietnamese ? "Hệ thống" : "System", count: systemCount },
    ];
  }, [myDecks, activeUserId, isVietnamese]);

  const filteredMyDecks = useMemo(
    () =>
      filterAndSortMyDecks(myDecks, {
        creatorFilter: myDecksCreatorFilter,
        sortOrder: myDecksSortOrder,
        currentUserId: activeUserId,
      }),
    [myDecks, myDecksCreatorFilter, myDecksSortOrder, activeUserId],
  );

  const communityCreatorOptions = useMemo(() => {
    const mineCount = communityDecks.filter((d) => isDeckOwnedByUser(d, activeUserId)).length;
    const othersCount = communityDecks.length - mineCount;
    return [
      { value: "ALL" as const, label: isVietnamese ? "Tất cả" : "All", count: communityDecks.length },
      { value: "MINE" as const, label: isVietnamese ? "Tôi tạo" : "By me", count: mineCount },
      { value: "OTHERS" as const, label: isVietnamese ? "Học viên khác" : "Other learners", count: othersCount },
    ];
  }, [communityDecks, activeUserId, isVietnamese]);

  const filteredCommunityDecks = useMemo(
    () =>
      filterAndSortCommunityDecks(communityDecks, {
        creatorFilter: communityCreatorFilter,
        sortOrder: communitySortOrder,
        currentUserId: activeUserId,
      }),
    [communityDecks, communityCreatorFilter, communitySortOrder, activeUserId],
  );

  const handleRequestDeleteDeck = async (deck: Deck) => {
    const currentUserId =
      (currentUser as any)?.user_id || (currentUser as any)?.id;
    const isOwnDeck =
      deck.creator_type === "USER" &&
      Boolean(currentUserId) &&
      ((deck as any).creator_id === currentUserId ||
        (deck as any).user_id === currentUserId);

    const deckId = String(
      deck._id || deck.id || (deck as any).deck_id?._id || (deck as any).deck_id
    );

    if (isOwnDeck) {
      setCheckingDeleteDeckId(deckId);
      try {
        const res = await vocabularyService.getDeckSaversCount(deckId);
        setPendingDeleteDeck({ deck, saversCount: res.savers_count || 0 });
      } catch {
        setPendingDeleteDeck({ deck, saversCount: 0 });
      } finally {
        setCheckingDeleteDeckId(null);
      }
    } else {
      setPendingDeleteDeck({ deck, saversCount: 0 });
    }
  };

  const handleDeleteDeckConfirm = async () => {
    if (!pendingDeleteDeck) return;
    const { deck, saversCount } = pendingDeleteDeck;
    const deckId = String(
      deck._id || deck.id || (deck as any).deck_id?._id || (deck as any).deck_id
    );
    const currentUserId =
      (currentUser as any)?.user_id || (currentUser as any)?.id;
    const isOwnDeck =
      deck.creator_type === "USER" &&
      Boolean(currentUserId) &&
      ((deck as any).creator_id === currentUserId ||
        (deck as any).user_id === currentUserId);

    setIsDeleting(true);
    try {
      if (isOwnDeck) {
        await vocabularyService.deleteDeck(deckId);
        if (saversCount > 0) {
          showAction(
            isVietnamese
              ? `Đã xóa bộ thẻ khỏi tài khoản của bạn (bảo lưu dữ liệu cho ${saversCount} người đang học)`
              : `Removed deck from your account (retained for ${saversCount} active learners)`
          );
        } else {
          showAction(
            isVietnamese
              ? `Đã xóa vĩnh viễn bộ thẻ "${deck.name || (deck as any).title}"`
              : `Permanently deleted deck "${deck.name || (deck as any).title}"`
          );
        }
      } else {
        await vocabularyService.unenrollDeck(deckId);
        showAction(
          isVietnamese
            ? `Đã gỡ bộ thẻ "${
                deck.name || (deck as any).title
              }" khỏi Bộ thẻ của tôi`
            : `Removed deck "${deck.name || (deck as any).title}" from My Decks`
        );
      }
      await queryClient.invalidateQueries({ queryKey: vocabularyKeys.all });
      setPendingDeleteDeck(null);
    } catch (err: unknown) {
      console.error("Lỗi khi xóa bộ thẻ:", err);
      showAction(
        isVietnamese
          ? "Không thể xóa bộ thẻ. Vui lòng thử lại"
          : "Failed to delete deck"
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_SIZE = 9;

  useEffect(() => {
    setCurrentPage(1);
  }, [activeTag, activeBand, activeTopics]);

  const totalPages = Math.ceil(filteredPacks.length / PAGE_SIZE);

  const paginatedPacks = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredPacks.slice(start, start + PAGE_SIZE);
  }, [filteredPacks, currentPage]);

  const scrollToCommunityDecks = () => {
    const el = document.getElementById("community-decks-section");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const completedToday = dailyProgress?.words_reviewed_today ?? 0;

  return (
    <>
      <main className="w-full px-4 py-5 sm:px-6 sm:py-7 lg:px-8">
        {dataError && (
          <div role="alert" className="mb-5 border border-error rounded-xl p-4">
            <p>
              {isVietnamese
                ? "Một phần dữ liệu chưa tải được. Các số đếm có thể chưa đầy đủ."
                : "Some data could not load. Counts may be incomplete."}
            </p>
            <Button variant="outline" onClick={retryData}>
              {isVietnamese ? "Thử lại" : "Retry"}
            </Button>
          </div>
        )}

        <VocabularyOverviewHub
          eyebrow={t("vocabulary.title")}
          isVietnamese={isVietnamese}
          masteryStats={masteryStats}
          dailyGoal={dailyGoal}
          onChangeDailyGoal={setDailyGoal}
          completedToday={completedToday}
          savedCount={savedCount}
          wrongWordsSummary={wrongWordsSummary}
          onStartDueReview={() => navigate("/vocabulary/learn/due-srs")}
          onStartLearning={scrollToCommunityDecks}
          onOpenNotebook={() => navigate("/vocabulary/notebook")}
          onViewWrongWords={() => navigate("/vocabulary/wrong-words")}
          onStartWrongWordsReview={() => navigate("/vocabulary/learn/wrong-words")}
        />

        <section className="mt-10">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <Layers3 size={22} />
              </div>
              <div>
                <h3 className="text-[17px] font-bold text-text-primary">
                  {isVietnamese ? "Bộ thẻ của tôi" : "My Vocabulary Decks"}
                </h3>
                <p className="text-[12px] text-text-secondary">
                  {isVietnamese
                    ? "Các bộ thẻ bạn đang tham gia học hoặc đã lưu vào danh sách cá nhân"
                    : "Decks you are actively studying or have enrolled in"}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!isVipUser && currentUser && (
                <div className="inline-flex items-center gap-3 rounded-2xl border border-border/80 bg-surface px-3.5 py-1.5 shadow-2xs">
                  <div className="flex items-center gap-1.5 text-[12px]">
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        ownedDecksCount >= ownedDecksLimit ? "bg-rose-500" : "bg-primary"
                      }`}
                    />
                    <span className="text-text-secondary">
                      {isVietnamese ? "Tự tạo" : "Created"}
                    </span>
                    <span
                      className={`font-bold ${
                        ownedDecksCount >= ownedDecksLimit ? "text-rose-600" : "text-text-primary"
                      }`}
                    >
                      {ownedDecksCount}/{ownedDecksLimit}
                    </span>
                  </div>

                  <span className="h-3.5 w-px bg-border" />

                  <div className="flex items-center gap-1.5 text-[12px]">
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        savedDecksCount >= savedDecksLimit ? "bg-rose-500" : "bg-emerald-500"
                      }`}
                    />
                    <span className="text-text-secondary">
                      {isVietnamese ? "Đã lưu" : "Saved"}
                    </span>
                    <span
                      className={`font-bold ${
                        savedDecksCount >= savedDecksLimit ? "text-rose-600" : "text-text-primary"
                      }`}
                    >
                      {savedDecksCount}/{savedDecksLimit}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setUpgradeModalOpen(true)}
                    className="inline-flex items-center gap-1 rounded-xl bg-zinc-900 dark:bg-amber-500/20 px-2.5 py-1 text-[11px] font-bold text-amber-300 border border-zinc-800 dark:border-amber-400/30 hover:bg-zinc-800 transition-colors cursor-pointer"
                  >
                    <Crown size={11} className="text-amber-400" />
                    <span>{isVietnamese ? "Mở khóa VIP" : "Go VIP"}</span>
                  </button>
                </div>
              )}
              <span className="rounded-full bg-surface-subtle px-3 py-1 text-[12px] font-semibold text-text-secondary">
                {filteredMyDecks.length}/{myDecks.length} {isVietnamese ? "bộ thẻ" : "decks"}
              </span>
            </div>
          </div>

          {myDecks.length > 0 && (
            <DeckSortFilterBar
              creatorFilter={myDecksCreatorFilter}
              creatorOptions={myDecksCreatorOptions}
              onCreatorFilterChange={setMyDecksCreatorFilter}
              sortOrder={myDecksSortOrder}
              onSortOrderChange={setMyDecksSortOrder}
              isVietnamese={isVietnamese}
            />
          )}

          {myDecks.length > 0 ? (
            filteredMyDecks.length > 0 ? (
              <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {filteredMyDecks.map((deck: Deck, idx) => (
                  <VocabularyMyDeckCard
                    key={deck._id || idx}
                    deck={deck}
                    index={idx}
                    currentUser={currentUser}
                    isVietnamese={isVietnamese}
                    isDeleting={
                      checkingDeleteDeckId === (deck._id || deck.id) && isDeleting
                    }
                    onDeckClick={handleDeckClick}
                    onToggleVisibility={handleToggleVisibility}
                    onCopyShareLink={handleCopyShareLink}
                    onRequestDelete={handleRequestDeleteDeck}
                  />
                ))}
              </div>
            ) : (
              <div className="mt-4 flex flex-col items-center justify-center rounded-2xl border border-dashed border-border/80 bg-surface p-6 text-center">
                <p className="text-[13px] font-medium text-text-secondary">
                  {isVietnamese
                    ? "Không có bộ thẻ nào phù hợp với bộ lọc người tạo đang chọn."
                    : "No decks match the selected creator filter."}
                </p>
                <button
                  type="button"
                  onClick={() => setMyDecksCreatorFilter("ALL")}
                  className="mt-2 text-[12px] font-semibold text-primary hover:underline cursor-pointer"
                >
                  {isVietnamese ? "Hiển thị tất cả bộ thẻ" : "Show all decks"}
                </button>
              </div>
            )
          ) : (
            <div className="mt-4 rounded-2xl border border-dashed border-border/80 bg-surface p-6 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <BookOpen size={24} />
              </div>
              <h4 className="mt-3 text-[15px] font-bold text-text-primary">
                {isVietnamese
                  ? "Bạn chưa tham gia bộ thẻ nào"
                  : "You have not enrolled in any deck yet"}
              </h4>
              <p className="mx-auto mt-1 max-w-md text-[13px] text-text-secondary">
                {isVietnamese
                  ? "Hãy chọn một bộ từ vựng từ danh sách bên dưới hoặc kho cộng đồng để thêm vào kế hoạch học tập hàng ngày của bạn."
                  : "Choose a deck from below or community repository to add to your daily study plan."}
              </p>
            </div>
          )}
        </section>

        <section id="community-decks-section" className="mt-10 scroll-mt-6">
          <Card className="overflow-hidden border-border/80 bg-gradient-to-br from-info/5 via-surface to-primary/5 shadow-sm">
            <CardContent className="p-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-info/10 text-info">
                    <Globe size={26} />
                  </div>
                  <div>
                    <h3 className="text-[17px] font-bold text-text-primary">
                      {isVietnamese
                        ? "Bộ thẻ chia sẻ từ cộng đồng"
                        : "Community Shared Decks"}
                    </h3>
                    <p className="mt-1 max-w-2xl text-[13px] text-text-secondary">
                      {isVietnamese
                        ? "Nơi tập hợp các bộ flashcard được học viên tự biên soạn và chia sẻ công khai. Bạn có thể tự do tham khảo, lưu về sổ tay hoặc luyện tập trực tiếp."
                        : "Explore vocabulary flashcards created and published by community learners. Practice directly or save them to your notebook."}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-3">
                  <Button
                    variant="outline"
                    className="gap-2 rounded-xl border-info/30 bg-surface text-info hover:bg-info/10"
                    onClick={() => navigate("/public-decks")}
                  >
                    <span>
                      {isVietnamese
                        ? "Khám phá tất cả bộ thẻ"
                        : "Explore All Decks"}
                    </span>
                    <ArrowRight size={16} />
                  </Button>
                </div>
              </div>

              {communityDecks.length > 0 && (
                <DeckSortFilterBar
                  creatorFilter={communityCreatorFilter}
                  creatorOptions={communityCreatorOptions}
                  onCreatorFilterChange={setCommunityCreatorFilter}
                  sortOrder={communitySortOrder}
                  onSortOrderChange={setCommunitySortOrder}
                  isVietnamese={isVietnamese}
                />
              )}

              {communityDecks.length > 0 ? (
                filteredCommunityDecks.length > 0 ? (
                  <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {filteredCommunityDecks.slice(0, 6).map((deck) => {
                      const deckId = (deck._id ||
                        (deck as any).deck_id) as string;
                      const isOwner =
                        Boolean(currentUser?.user_id) &&
                        deck.creator_id === currentUser?.user_id;
                      const isEnrolled = enrolledDeckIdSet.has(deckId);
                      const isSaving = savingDeckId === deckId;
                      const createdDateLabel = formatDeckCreatedDate(deck, isVietnamese);

                      return (
                        <div
                          key={deckId}
                          className="group flex flex-col justify-between rounded-xl border border-border bg-surface p-4 transition-all hover:border-info/40 hover:shadow-md"
                        >
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <h4 className="text-[14px] font-semibold text-text-primary group-hover:text-info line-clamp-1">
                                {isVietnamese && deck.name_vi
                                  ? deck.name_vi
                                  : deck.name}
                              </h4>
                              <span className="shrink-0 rounded-full bg-surface-subtle px-2 py-0.5 text-[11px] font-medium text-text-tertiary">
                                {deck.card_count || 0}{" "}
                                {isVietnamese ? "từ" : "cards"}
                              </span>
                            </div>
                            <p className="mt-1.5 text-[12px] text-text-secondary line-clamp-2">
                              {deck.description ||
                                (isVietnamese
                                  ? "Bộ thẻ chia sẻ bởi học viên"
                                  : "Community shared flashcard deck")}
                            </p>
                          </div>

                          <div className="mt-3 flex items-center justify-between gap-2 border-t border-border/60 pt-3">
                            <div className="flex flex-wrap items-center gap-2 text-[11px] text-text-tertiary">
                              <span className="flex items-center gap-1">
                                <Users size={12} />
                                {(deck.total_users || 0).toLocaleString()}{" "}
                                {isVietnamese ? "học viên" : "learners"}
                              </span>
                              {createdDateLabel ? (
                                <span className="flex items-center gap-1">
                                  <Calendar size={11} />
                                  {createdDateLabel}
                                </span>
                              ) : null}
                            </div>

                            <div className="flex items-center gap-1.5">
                              {isOwner ? (
                                <span className="rounded-md bg-amber-500/10 px-2 py-1 text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                                  {isVietnamese ? "Bộ thẻ của bạn" : "Your Deck"}
                                </span>
                              ) : isEnrolled ? (
                                <span className="flex items-center gap-1 rounded-md bg-indigo-500/10 px-2 py-1 text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                                  <Check size={12} />
                                  {isVietnamese ? "Đã lưu" : "Enrolled"}
                                </span>
                              ) : (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  disabled={isSaving}
                                  className="h-7 gap-1 border-info/40 px-2 text-[11px] font-semibold text-info hover:bg-info/10"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleEnrollCommunityDeck(deck);
                                  }}
                                >
                                  {isSaving ? (
                                    <Loader2 size={12} className="animate-spin" />
                                  ) : (
                                    <Bookmark size={12} />
                                  )}
                                  <span>{isVietnamese ? "Lưu" : "Save"}</span>
                                </Button>
                              )}

                              <Button
                                size="sm"
                                className="h-7 bg-info px-2.5 text-[11px] font-semibold text-white hover:bg-info/90"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDeckClick(deck);
                                }}
                              >
                                {isVietnamese ? "Học ngay" : "Study"}
                              </Button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="mt-5 flex flex-col items-center justify-center rounded-xl border border-dashed border-info/30 bg-surface px-4 py-6 text-center">
                    <p className="text-[13px] font-medium text-text-secondary">
                      {isVietnamese
                        ? "Không có bộ thẻ cộng đồng nào phù hợp với bộ lọc đang chọn."
                        : "No community decks match the selected creator filter."}
                    </p>
                    <button
                      type="button"
                      onClick={() => setCommunityCreatorFilter("ALL")}
                      className="mt-2 text-[12px] font-semibold text-info hover:underline cursor-pointer"
                    >
                      {isVietnamese ? "Hiển thị tất cả bộ thẻ cộng đồng" : "Show all community decks"}
                    </button>
                  </div>
                )
              ) : (
                <div className="mt-5 flex items-center justify-between rounded-xl border border-dashed border-info/30 bg-info/5 px-4 py-3 text-[13px] text-text-secondary">
                  <span className="flex items-center gap-2">
                    <Sparkles size={16} className="text-info" />
                    {isVietnamese
                      ? "Chưa có bộ thẻ nào được chia sẻ từ học viên. Bạn muốn chia sẻ bộ thẻ cá nhân cho cộng đồng?"
                      : "No user public decks yet. Want to publish your personal deck for others?"}
                  </span>
                  <button
                    onClick={() => navigate("/public-decks")}
                    className="font-semibold text-info hover:underline"
                  >
                    {isVietnamese
                      ? "Xem kho cộng đồng →"
                      : "Visit community repository →"}
                  </button>
                </div>
              )}
            </CardContent>
          </Card>
        </section>

        <section className="mt-8">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="flex items-center gap-2 text-[16px] font-semibold text-text-primary">
                <GraduationCap className="text-primary" size={20} />
                {isVietnamese ? "DANH SÁCH BỘ THẺ" : "ALL VOCABULARY DECKS"}
              </h3>
              <p className="mt-0.5 text-[12px] text-text-secondary">
                {isVietnamese
                  ? "Phân loại theo Mục tiêu điểm số (Target Band), Chủ đề và Dạng bài thi"
                  : "Filtered by Target Band, Topic and Exam Parts"}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[12px] font-medium text-text-secondary">
                {filteredPacks.length}{" "}
                {isVietnamese ? "bộ thẻ phù hợp" : "matching decks"}
              </span>
              {(activeBand !== "all" ||
                activeTopics.length > 0 ||
                activeTag !== "all") && (
                <button
                  onClick={() => {
                    setActiveBand("all");
                    setActiveTopics([]);
                    setActiveTag("all");
                  }}
                  className="flex items-center gap-1 rounded-lg border border-border bg-surface px-2 py-1 text-[11px] font-medium text-text-tertiary transition hover:text-text-primary"
                >
                  <RotateCcw size={12} />
                  {isVietnamese ? "Đặt lại" : "Reset"}
                </button>
              )}
            </div>
          </div>

          <div className="mt-4 space-y-3 rounded-2xl border border-border/80 bg-surface/80 p-4 shadow-sm backdrop-blur-sm">
            <div>
              <div className="mb-2 flex items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-text-tertiary">
                  🎯{" "}
                  {isVietnamese
                    ? "Mục tiêu điểm (Target Band):"
                    : "Target Band:"}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {targetBands.map((b) => {
                  const isSelected = activeBand === b.value;
                  return (
                    <button
                      key={b.value}
                      onClick={() => setActiveBand(b.value)}
                      className={`flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-[12px] font-semibold transition-all ${
                        isSelected
                          ? "bg-primary text-white shadow-sm ring-2 ring-primary/30"
                          : "bg-surface-subtle text-text-secondary hover:bg-surface-hover hover:text-text-primary"
                      }`}
                    >
                      {isSelected && <Check size={14} />}
                      {isVietnamese ? b.label : b.labelEn}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="border-t border-border/60 pt-3">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-text-tertiary">
                  🏷️{" "}
                  {isVietnamese
                    ? "Chủ đề từ vựng (Topic):"
                    : "Vocabulary Topic:"}
                </span>
                <span className="text-[11px] text-text-tertiary">
                  {activeTopics.length > 0
                    ? `${isVietnamese ? "Đã chọn" : "Selected"} ${activeTopics.length} • `
                    : ""}
                  {availableTopics.length}{" "}
                  {isVietnamese ? "chủ đề có sẵn" : "topics available"}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => setActiveTopics([])}
                  className={`rounded-xl px-3 py-1.5 text-[12px] font-medium transition-all ${
                    activeTopics.length === 0
                      ? "bg-text-primary text-surface shadow-sm"
                      : "bg-surface-subtle text-text-secondary hover:bg-surface-hover hover:text-text-primary"
                  }`}
                >
                  {isVietnamese ? "Tất cả chủ đề" : "All Topics"}
                </button>
                {availableTopics.slice(0, 10).map((top) => {
                  const topicId = String(top._id);
                  const isSelected = activeTopics.includes(topicId);
                  return (
                    <button
                      key={top._id}
                      onClick={() => toggleTopic(topicId)}
                      className={`flex items-center gap-1 rounded-xl px-3 py-1.5 text-[12px] font-medium transition-all ${
                        isSelected
                          ? "bg-primary text-white shadow-sm ring-2 ring-primary/30"
                          : "bg-surface-subtle text-text-secondary hover:bg-surface-hover hover:text-text-primary"
                      }`}
                    >
                      {isSelected && <Check size={13} />}
                      {isVietnamese ? top.name_vi || top.name_en : top.name_en}
                    </button>
                  );
                })}
                {availableTopics.length > 10 && (
                  <VocabularyTopicMultiSelect
                    topics={availableTopics.slice(10)}
                    selectedTopicIds={activeTopics.filter((id) =>
                      availableTopics.slice(10).some((t) => String(t._id) === id)
                    )}
                    onChange={(nextExtraIds) => {
                      const quickTopicIds = new Set(
                        availableTopics.slice(0, 10).map((t) => String(t._id))
                      );
                      const preservedQuickIds = activeTopics.filter((id) =>
                        quickTopicIds.has(id)
                      );
                      setActiveTopics([
                        ...preservedQuickIds,
                        ...nextExtraIds.filter((id) => !quickTopicIds.has(id)),
                      ]);
                    }}
                    isVietnamese={isVietnamese}
                  />
                )}
              </div>
            </div>

            <div className="border-t border-border/60 pt-3">
              <div className="mb-2 flex items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-text-tertiary">
                  📖 {isVietnamese ? "Dạng bài thi (Exam Part):" : "Exam Part:"}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {[
                  {
                    id: "all",
                    label: isVietnamese ? "Tất cả Part" : "All Parts",
                  },
                  {
                    id: "PART_1",
                    label: isVietnamese
                      ? "Part 1 (Tranh ảnh)"
                      : "Part 1 (Photographs)",
                  },
                  {
                    id: "PART_2",
                    label: isVietnamese
                      ? "Part 2 (Hỏi đáp)"
                      : "Part 2 (Question-Response)",
                  },
                  {
                    id: "PART_3_4",
                    label: isVietnamese
                      ? "Part 3-4 (Hội thoại & Độc thoại)"
                      : "Part 3-4 (Conversations & Talks)",
                  },
                  {
                    id: "PART_5_6",
                    label: isVietnamese
                      ? "Part 5-6 (Ngữ pháp & Đoạn văn)"
                      : "Part 5-6 (Incomplete Sentences & Text)",
                  },
                  {
                    id: "PART_7",
                    label: isVietnamese
                      ? "Part 7 (Đọc hiểu)"
                      : "Part 7 (Reading Comprehension)",
                  },
                ].map((p) => {
                  const isSelected = activeTag === p.id;
                  return (
                    <button
                      key={p.id}
                      onClick={() => setActiveTag(p.id)}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-all ${
                        isSelected
                          ? "bg-info text-white shadow-sm ring-2 ring-info/30"
                          : "bg-surface-subtle text-text-tertiary hover:bg-surface-hover hover:text-text-secondary"
                      }`}
                    >
                      {p.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {isLoading ? (
            <div className="mt-8 flex h-32 items-center justify-center">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
            </div>
          ) : filteredPacks.length > 0 ? (
            <>
              <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {paginatedPacks.map((pack: Deck, idx) => {
                  const packTopic = pack.topic_id
                    ? topicMap.get(String(pack.topic_id))
                    : null;
                  const isEnrolled = enrolledDeckIdSet.has(
                    String(pack._id || pack.id)
                  );

                  return (
                    <VocabularyDeckCard
                      key={pack._id || idx}
                      pack={pack}
                      index={idx}
                      packTopic={packTopic}
                      isEnrolled={isEnrolled}
                      isVietnamese={isVietnamese}
                      onDeckClick={handleDeckClick}
                    />
                  );
                })}
              </div>

              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={setCurrentPage}
                itemsPerPage={PAGE_SIZE}
                totalItems={filteredPacks.length}
                itemLabel={isVietnamese ? "bộ thẻ" : "decks"}
                className="mt-8"
              />
            </>
          ) : (
            <div className="mt-8 rounded-2xl border border-dashed border-border p-8 text-center">
              <p className="text-[14px] font-medium text-text-secondary">
                {isVietnamese
                  ? "Không tìm thấy bộ thẻ nào phù hợp với bộ lọc hiện tại"
                  : "No vocabulary decks match your selected filters"}
              </p>
              <Button
                variant="outline"
                size="sm"
                className="mt-3"
                onClick={() => {
                  setActiveBand("all");
                  setActiveTopics([]);
                  setActiveTag("all");
                }}
              >
                {isVietnamese ? "Xóa toàn bộ bộ lọc" : "Clear all filters"}
              </Button>
            </div>
          )}
        </section>
      </main>

      <Modal
        open={Boolean(pendingPrivacyDeck)}
        onClose={cancelSwitchToPrivate}
        title={
          isVietnamese
            ? "Xác nhận chuyển sang Riêng tư"
            : "Confirm Switch to Private"
        }
      >
        <div className="p-1">
          <div className="flex items-start gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-500/15 text-amber-500">
              <AlertTriangle size={22} />
            </div>
            <div>
              <p className="text-[14px] text-text-primary">
                {isVietnamese ? (
                  <>
                    Có{" "}
                    <span className="font-bold text-amber-600 dark:text-amber-400">
                      {pendingPrivacyDeck?.saversCount}
                    </span>{" "}
                    người đang lưu bộ thẻ{" "}
                    <span className="font-semibold">
                      &quot;
                      {pendingPrivacyDeck?.deck.name_vi ||
                        pendingPrivacyDeck?.deck.name}
                      &quot;
                    </span>{" "}
                    của bạn.
                  </>
                ) : (
                  <>
                    There are{" "}
                    <span className="font-bold text-amber-600 dark:text-amber-400">
                      {pendingPrivacyDeck?.saversCount}
                    </span>{" "}
                    learners who have saved your deck{" "}
                    <span className="font-semibold">
                      &quot;{pendingPrivacyDeck?.deck.name}&quot;
                    </span>
                    .
                  </>
                )}
              </p>
              <p className="mt-2 text-[12.5px] leading-relaxed text-text-secondary">
                {isVietnamese
                  ? "Nếu chuyển sang Riêng tư, bộ thẻ sẽ rút khỏi kho cộng đồng và người dùng mới sẽ không thể tìm thấy hoặc lưu thêm. Những học viên đã lưu trước đó vẫn giữ bộ thẻ này trong danh sách và tiếp tục học bình thường."
                  : "Making this deck private removes it from the public community list for new users. Learners who already saved it will keep the deck in their library and can continue studying."}
              </p>
              <p className="mt-2 text-[13px] font-medium text-text-primary">
                {isVietnamese
                  ? "Bạn có chắc chắn muốn chuyển bộ thẻ này sang Riêng tư không?"
                  : "Are you sure you want to make this deck private?"}
              </p>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-end gap-2.5">
            <Button variant="outline" size="sm" onClick={cancelSwitchToPrivate}>
              {isVietnamese ? "Hủy bỏ" : "Cancel"}
            </Button>
            <Button
              size="sm"
              className="bg-amber-600 font-medium text-white hover:bg-amber-700"
              onClick={confirmSwitchToPrivate}
            >
              {isVietnamese ? "Đồng ý chuyển riêng tư" : "Make Private"}
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={Boolean(pendingDeleteDeck)}
        onClose={() => {
          if (!isDeleting) setPendingDeleteDeck(null);
        }}
        title={
          pendingDeleteDeck &&
          pendingDeleteDeck.deck.creator_type === "USER" &&
          Boolean((currentUser as any)?.user_id || (currentUser as any)?.id) &&
          ((pendingDeleteDeck.deck as any).creator_id ===
            ((currentUser as any)?.user_id || (currentUser as any)?.id) ||
            (pendingDeleteDeck.deck as any).user_id ===
              ((currentUser as any)?.user_id || (currentUser as any)?.id))
            ? pendingDeleteDeck.saversCount > 0
              ? isVietnamese
                ? "Xác nhận xóa bộ thẻ đang có người theo học"
                : "Confirm Delete Shared Deck"
              : isVietnamese
              ? "Xác nhận xóa vĩnh viễn bộ thẻ"
              : "Confirm Permanent Deletion"
            : isVietnamese
            ? "Gỡ bộ thẻ khỏi danh sách"
            : "Remove from My Decks"
        }
      >
        {pendingDeleteDeck &&
          (() => {
            const { deck, saversCount } = pendingDeleteDeck;
            const currentUserId =
              (currentUser as any)?.user_id || (currentUser as any)?.id;
            const isOwn =
              deck.creator_type === "USER" &&
              Boolean(currentUserId) &&
              ((deck as any).creator_id === currentUserId ||
                (deck as any).user_id === currentUserId);
            const deckTitle =
              isVietnamese && deck.name_vi
                ? deck.name_vi
                : deck.name || (deck as any).title;

            if (isOwn && saversCount > 0) {
              return (
                <div className="p-1">
                  <div className="flex items-start gap-3.5">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-500/15 text-amber-500">
                      <AlertTriangle size={22} />
                    </div>
                    <div>
                      <p className="text-[14px] text-text-primary">
                        {isVietnamese ? (
                          <>
                            Có{" "}
                            <span className="font-bold text-amber-600 dark:text-amber-400">
                              {saversCount}
                            </span>{" "}
                            người đang lưu và học bộ thẻ{" "}
                            <span className="font-semibold text-text-primary">
                              &quot;{deckTitle}&quot;
                            </span>{" "}
                            của bạn.
                          </>
                        ) : (
                          <>
                            There are{" "}
                            <span className="font-bold text-amber-600 dark:text-amber-400">
                              {saversCount}
                            </span>{" "}
                            learners actively studying your deck{" "}
                            <span className="font-semibold">
                              &quot;{deckTitle}&quot;
                            </span>
                            .
                          </>
                        )}
                      </p>
                      <p className="mt-2 text-[12.5px] leading-relaxed text-text-secondary">
                        {isVietnamese
                          ? "Nếu bạn xóa, bộ thẻ này sẽ biến mất vĩnh viễn khỏi danh sách của bạn và rút khỏi kho cộng đồng. Tuy nhiên, để không làm mất dữ liệu học tập và chuỗi ghi nhớ SRS của các học viên đã lưu trước đó, họ vẫn sẽ được giữ lại bản sao để tiếp tục ôn tập."
                          : "If deleted, this deck will be permanently removed from your personal account and withdrawn from the community repository. However, learners who already saved it will retain their copy to avoid losing their SRS learning progress."}
                      </p>
                      <p className="mt-2 text-[13px] font-medium text-text-primary">
                        {isVietnamese
                          ? "Bạn có chắc chắn muốn xóa bộ thẻ này khỏi tài khoản của mình không?"
                          : "Are you sure you want to remove this deck from your account?"}
                      </p>
                    </div>
                  </div>

                  <div className="mt-6 flex items-center justify-end gap-2.5">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={isDeleting}
                      onClick={() => setPendingDeleteDeck(null)}
                    >
                      {isVietnamese ? "Hủy bỏ" : "Cancel"}
                    </Button>
                    <Button
                      size="sm"
                      disabled={isDeleting}
                      className="bg-amber-600 font-medium text-white hover:bg-amber-700"
                      onClick={handleDeleteDeckConfirm}
                    >
                      {isDeleting
                        ? isVietnamese
                          ? "Đang xóa..."
                          : "Deleting..."
                        : isVietnamese
                        ? "Đồng ý xóa khỏi tài khoản"
                        : "Remove from My Account"}
                    </Button>
                  </div>
                </div>
              );
            }

            if (isOwn) {
              return (
                <div className="p-1">
                  <div className="flex items-start gap-3.5">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-destructive/15 text-destructive">
                      <Trash2 size={22} />
                    </div>
                    <div>
                      <p className="text-[14px] text-text-primary">
                        {isVietnamese ? (
                          <>
                            Bạn có chắc muốn xóa vĩnh viễn bộ thẻ{" "}
                            <span className="font-semibold text-text-primary">
                              &quot;{deckTitle}&quot;
                            </span>{" "}
                            không?
                          </>
                        ) : (
                          <>
                            Are you sure you want to permanently delete deck{" "}
                            <span className="font-semibold">
                              &quot;{deckTitle}&quot;
                            </span>
                            ?
                          </>
                        )}
                      </p>
                      <p className="mt-2 text-[12.5px] leading-relaxed text-text-secondary">
                        {isVietnamese
                          ? "Hành động này không thể hoàn tác. Chưa có học viên nào khác lưu bộ thẻ này, toàn bộ các thẻ từ vựng bên trong sẽ bị xóa vĩnh viễn khỏi hệ thống."
                          : "This action cannot be undone. No other learners have saved this deck, and all cards within will be permanently deleted."}
                      </p>
                    </div>
                  </div>

                  <div className="mt-6 flex items-center justify-end gap-2.5">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={isDeleting}
                      onClick={() => setPendingDeleteDeck(null)}
                    >
                      {isVietnamese ? "Hủy bỏ" : "Cancel"}
                    </Button>
                    <Button
                      size="sm"
                      disabled={isDeleting}
                      className="bg-destructive font-medium text-white hover:bg-destructive/90"
                      onClick={handleDeleteDeckConfirm}
                    >
                      {isDeleting
                        ? isVietnamese
                          ? "Đang xóa..."
                          : "Deleting..."
                        : isVietnamese
                        ? "Xóa vĩnh viễn"
                        : "Permanently Delete"}
                    </Button>
                  </div>
                </div>
              );
            }

            return (
              <div className="p-1">
                <div className="flex items-start gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-destructive/15 text-destructive">
                    <Trash2 size={22} />
                  </div>
                  <div>
                    <p className="text-[14px] text-text-primary">
                      {isVietnamese ? (
                        <>
                          Bạn có chắc muốn gỡ bộ thẻ{" "}
                          <span className="font-semibold text-text-primary">
                            &quot;{deckTitle}&quot;
                          </span>{" "}
                          khỏi danh sách học của bạn?
                        </>
                      ) : (
                        <>
                          Are you sure you want to remove{" "}
                          <span className="font-semibold">
                            &quot;{deckTitle}&quot;
                          </span>{" "}
                          from your study list?
                        </>
                      )}
                    </p>
                    <p className="mt-2 text-[12.5px] leading-relaxed text-text-secondary">
                      {isVietnamese
                        ? "Bộ thẻ sẽ được gỡ khỏi danh sách 'Bộ thẻ của tôi'. Bạn vẫn có thể tìm thấy và lưu lại bộ thẻ này bất cứ lúc nào từ kho thư viện."
                        : "This deck will be removed from your personal list. You can re-enroll or study it again from the library anytime."}
                    </p>
                  </div>
                </div>

                <div className="mt-6 flex items-center justify-end gap-2.5">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={isDeleting}
                    onClick={() => setPendingDeleteDeck(null)}
                  >
                    {isVietnamese ? "Hủy bỏ" : "Cancel"}
                  </Button>
                  <Button
                    size="sm"
                    disabled={isDeleting}
                    className="bg-destructive font-medium text-white hover:bg-destructive/90"
                    onClick={handleDeleteDeckConfirm}
                  >
                    {isDeleting
                      ? isVietnamese
                        ? "Đang gỡ..."
                        : "Removing..."
                      : isVietnamese
                      ? "Gỡ khỏi danh sách"
                      : "Remove"}
                  </Button>
                </div>
              </div>
            );
          })()}
      </Modal>

      <UpgradeModal
        open={upgradeModalOpen}
        onOpenChange={setUpgradeModalOpen}
      />
    </>
  );
}
