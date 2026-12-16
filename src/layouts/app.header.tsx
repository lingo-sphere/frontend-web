// Header tiện ích chính của hệ thống, quản lý tìm kiếm, giỏ hàng, thông báo và tài khoản.

"use client";

import { memo, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { Heart, ShoppingCart } from "lucide-react";
import { useMounted } from "@/hooks/use.mounted";

import { Button } from "@/components/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/tooltip";
import { Icon } from "@/components/icon.map";
import { HeaderMyLearningHover } from "@/layouts/header.learning";
import { HeaderWishlistHover } from "@/layouts/header.wishlist";
import { HeaderCartHover } from "@/layouts/header.cart";
import { HeaderSearchDictionary } from "@/layouts/header.search";
import { HeaderStatsBadges } from "@/layouts/header.stats";
import { HeaderNotificationDropdown } from "@/layouts/header.notification";
import { HeaderUserSection } from "@/layouts/header.user";
import { useAppSidebarActions, useAppTheme } from "@/contexts/app.context";
import { useAuthStore } from "@/features/auth/store/auth.store";
import { useCartQuery } from "@/features/cart/hooks/use.cart.query";
import { useWishlistQuery } from "@/features/cart/hooks/use.wishlist.query";
import { useGamificationProfileQuery } from "@/features/progress/hooks/use.progress.query";
import { useNavigate } from "@/lib/navigation";
import { NAVIGATION_GUARD_INTERCEPTED_EVENT } from "@/lib/navigation.guard";
import {
  useMyNotifications,
  useMarkNotificationAsReadMutation,
  useMarkAllNotificationsAsReadMutation,
} from "@/features/notifications/hooks/use.notifications.query";
import { useLanguage } from "@/hooks/use.language";
import {
  FLY_TARGETS,
  useFlyAnimationStore,
} from "@/store/fly.animation.store";
import { tUi, useUiLanguage } from '@/i18n/ui.text'

const DictionaryModal = dynamic(
  () =>
    import("@/features/vocabulary/components/dictionary.modal").then(
      (mod) => mod.DictionaryModal
    ),
  { ssr: false }
);

const UpgradeModal = dynamic(
  () =>
    import("@/features/upgrade/components/upgrade.modal").then(
      (mod) => mod.UpgradeModal
    ),
  { ssr: false }
);

export { getRemainingSubscriptionText } from "@/layouts/header.utils";

interface UtilityHeaderProps {
  onAction: (message: string) => void;
}

export const UtilityHeader = memo(function UtilityHeader({
  onAction,
}: UtilityHeaderProps) {
  useUiLanguage()
  const mounted = useMounted();
  const router = useRouter();
  const { currentLanguage, toggleLanguage, isVietnamese } = useLanguage();
  const [dictionaryOpen, setDictionaryOpen] = useState(false);
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const { theme, toggleTheme } = useAppTheme();
  const { setMobileSidebarOpen } = useAppSidebarActions();
  const user = useAuthStore((state) => state.user);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const logout = useAuthStore((state) => state.logout);
  const { data: cart } = useCartQuery(isAuthenticated);
  const { data: wishlist } = useWishlistQuery(isAuthenticated);
  const cartItemCount = cart?.total_items || cart?.items?.length || 0;
  const wishlistCount = wishlist?.total_items || wishlist?.items?.length || 0;
  const cartPulseKey = useFlyAnimationStore((state) => state.cartPulseKey);
  const wishlistPulseKey = useFlyAnimationStore(
    (state) => state.wishlistPulseKey
  );
  const navigate = useNavigate();
  const [hoveredHeaderMenu, setHoveredHeaderMenu] = useState<string | null>(
    null
  );
  const hoverTimerRef = useRef<NodeJS.Timeout | null>(null);

  const { data: notifications = [] } = useMyNotifications(
    undefined,
    isAuthenticated
  );
  const { mutate: markNotificationAsRead } =
    useMarkNotificationAsReadMutation();
  const { mutate: markAllNotificationsAsRead } =
    useMarkAllNotificationsAsReadMutation();
  const { data: gamification } = useGamificationProfileQuery(isAuthenticated);
  const streak = gamification?.current_streak ?? user?.streak_count ?? 0;

  useEffect(() => {
    const handleGuardIntercepted = () => {
      if (hoverTimerRef.current) {
        clearTimeout(hoverTimerRef.current);
        hoverTimerRef.current = null;
      }
      setHoveredHeaderMenu(null);
    };
    window.addEventListener(NAVIGATION_GUARD_INTERCEPTED_EVENT, handleGuardIntercepted);
    return () => {
      window.removeEventListener(NAVIGATION_GUARD_INTERCEPTED_EVENT, handleGuardIntercepted);
      if (hoverTimerRef.current) {
        clearTimeout(hoverTimerRef.current);
      }
    };
  }, []);

  const handleMouseEnter = (
    menu: "learning" | "wishlist" | "cart" | "notifications" | "user"
  ) => {
    if (hoverTimerRef.current) {
      clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
    if (menu === "learning") {
      router.prefetch("/courses?tab=my-courses");
    } else if (menu === "wishlist") {
      router.prefetch("/courses?tab=wishlist");
    } else if (menu === "cart") {
      router.prefetch("/cart");
    } else if (menu === "notifications") {
      router.prefetch("/notifications");
    }
    setHoveredHeaderMenu(menu);
  };

  const handleMouseLeave = () => {
    if (hoverTimerRef.current) {
      clearTimeout(hoverTimerRef.current);
    }
    hoverTimerRef.current = setTimeout(() => {
      setHoveredHeaderMenu(null);
      hoverTimerRef.current = null;
    }, 250);
  };

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const handleMarkAsRead = (id: string) => {
    markNotificationAsRead(id);
  };

  const isVi = mounted ? isVietnamese : true;
  const languageLabel = (currentLanguage || "vi").toUpperCase();

  const isVipUser = Boolean(
    user?.is_premium ||
      (user?.subscription_expires_at &&
        new Date(user.subscription_expires_at) > new Date()) ||
      user?.role === "INSTRUCTOR" ||
      user?.role === "ADMIN"
  );

  return (
    <>
      <header className="sticky top-0 z-40 flex min-h-[72px] shrink-0 items-center justify-between gap-4 border-b border-border bg-surface/95 px-4 py-3 backdrop-blur-md shadow-xs sm:px-6 lg:px-8">
        <HeaderSearchDictionary
          onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
          onOpenDictionary={() => setDictionaryOpen(true)}
          isVi={isVi}
        />

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
          <HeaderStatsBadges
            mounted={mounted}
            isPremium={isVipUser}
            isVi={isVi}
            streak={streak}
            streakFreezesLeft={gamification?.streak_freezes_left}
            onAction={onAction}
            onOpenUpgrade={() => setUpgradeOpen(true)}
          />

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                aria-label={
                  isVi ? "Switch to English" : "Chuyển sang Tiếng Việt"
                }
                className="h-9 rounded-xl border-border px-3 text-[12px] font-bold text-text-secondary cursor-pointer"
                onClick={toggleLanguage}
                variant="outline"
              >
                <span suppressHydrationWarning>{languageLabel}</span>
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              {isVi ? "Chuyển sang English" : "Switch to Tiếng Việt"}
            </TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                aria-label={
                  theme === "light" ? tUi('Bật dark mode') : tUi('Bật light mode')
                }
                className="h-9 w-9 rounded-xl border-border cursor-pointer"
                onClick={toggleTheme}
                size="icon"
                variant="outline"
              >
                <Icon name={theme === "light" ? "moon" : "sun"} size={17} />
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              {theme === "light" ? "Dark mode" : "Light mode"}
            </TooltipContent>
          </Tooltip>

          <div
            className="relative hidden md:block"
            onMouseEnter={() => handleMouseEnter("learning")}
            onMouseLeave={handleMouseLeave}
          >
            <button
              onClick={() => navigate("/courses?tab=my-courses")}
              className={`h-9 px-3 text-[13px] font-semibold transition-all rounded-xl flex items-center gap-1 cursor-pointer ${
                hoveredHeaderMenu === "learning"
                  ? "text-primary bg-primary/10"
                  : "text-text-secondary hover:text-text-primary hover:bg-surface-subtle"
              }`}
            >
              <span suppressHydrationWarning>
                {isVi ? "Khóa học của tôi" : "My learning"}
              </span>
            </button>
            <HeaderMyLearningHover isOpen={hoveredHeaderMenu === "learning"} />
          </div>

          <div
            className="relative"
            onMouseEnter={() => handleMouseEnter("wishlist")}
            onMouseLeave={handleMouseLeave}
          >
            <Button
              aria-label={isVi ? "Danh sách yêu thích" : "Wishlist"}
              data-fly-target={FLY_TARGETS.wishlist}
              className={`relative h-9 w-9 rounded-xl border transition-all cursor-pointer ${
                hoveredHeaderMenu === "wishlist"
                  ? "border-red-500/40 bg-red-500/10 text-red-500 shadow-xs"
                  : "border-border hover:bg-surface-subtle text-text-primary"
              }`}
              onClick={() => navigate("/courses?tab=wishlist")}
              size="icon"
              variant="outline"
            >
              {wishlistPulseKey > 0 && (
                <span
                  key={`wish-ripple-${wishlistPulseKey}`}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-xl animate-fly-ripple-heart"
                />
              )}
              <span
                key={`wish-icon-${wishlistPulseKey}`}
                className={
                  wishlistPulseKey > 0
                    ? "inline-flex items-center justify-center animate-fly-heart-impact"
                    : "inline-flex items-center justify-center"
                }
              >
                <Heart size={17} />
              </span>
              {mounted && wishlistCount > 0 && (
                <span
                  key={`wish-badge-${wishlistPulseKey}`}
                  className={`absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white shadow-sm ${
                    wishlistPulseKey > 0 ? "animate-fly-target-pop" : ""
                  }`}
                >
                  {wishlistCount > 9 ? "9+" : wishlistCount}
                </span>
              )}
            </Button>
            <HeaderWishlistHover isOpen={hoveredHeaderMenu === "wishlist"} />
          </div>

          <div
            className="relative"
            onMouseEnter={() => handleMouseEnter("cart")}
            onMouseLeave={handleMouseLeave}
          >
            <Button
              aria-label={isVi ? "Giỏ hàng" : "Shopping Cart"}
              data-fly-target={FLY_TARGETS.cart}
              className={`relative h-9 w-9 rounded-xl border transition-all cursor-pointer ${
                hoveredHeaderMenu === "cart"
                  ? "border-primary/40 bg-primary/10 text-primary shadow-xs"
                  : "border-border hover:bg-surface-subtle text-text-primary"
              }`}
              onClick={() => navigate("/cart")}
              size="icon"
              variant="outline"
            >
              {cartPulseKey > 0 && (
                <span
                  key={`cart-ripple-${cartPulseKey}`}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-xl animate-fly-ripple-primary"
                />
              )}
              <span
                key={`cart-icon-${cartPulseKey}`}
                className={
                  cartPulseKey > 0
                    ? "inline-flex items-center justify-center animate-fly-target-pop"
                    : "inline-flex items-center justify-center"
                }
              >
                <ShoppingCart size={17} />
              </span>
              {mounted && cartItemCount > 0 && (
                <span
                  key={`cart-badge-${cartPulseKey}`}
                  className={`absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-white shadow-sm ${
                    cartPulseKey > 0 ? "animate-fly-target-pop" : ""
                  }`}
                >
                  {cartItemCount > 9 ? "9+" : cartItemCount}
                </span>
              )}
            </Button>
            <HeaderCartHover isOpen={hoveredHeaderMenu === "cart"} />
          </div>

          <HeaderNotificationDropdown
            notifications={notifications}
            unreadCount={unreadCount}
            isOpen={hoveredHeaderMenu === "notifications"}
            onMouseEnter={() => handleMouseEnter("notifications")}
            onMouseLeave={handleMouseLeave}
            onNavigate={() => {
              if (hoverTimerRef.current) {
                clearTimeout(hoverTimerRef.current);
                hoverTimerRef.current = null;
              }
              setHoveredHeaderMenu(null);
              navigate("/notifications");
            }}
            onClose={() => {
              setHoveredHeaderMenu(null);
            }}
            onMarkAsRead={handleMarkAsRead}
            onMarkAllAsRead={() => markAllNotificationsAsRead()}
            onAction={onAction}
            isVi={isVi}
          />

          <HeaderUserSection
            mounted={mounted}
            isAuthenticated={isAuthenticated}
            user={user ? { ...user, is_premium: isVipUser } : null}
            isVi={isVi}
            isHovered={hoveredHeaderMenu === "user"}
            onMouseEnter={() => handleMouseEnter("user")}
            onMouseLeave={handleMouseLeave}
            onCloseHover={() => setHoveredHeaderMenu(null)}
            onLanguageToggle={toggleLanguage}
            currentLanguage={languageLabel as "VI" | "EN"}
            onOpenAuth={() => navigate("/login")}
            onOpenUpgrade={() => setUpgradeOpen(true)}
            onLogout={() => logout()}
          />
        </div>
      </header>

      {dictionaryOpen && (
        <DictionaryModal
          open={dictionaryOpen}
          onAction={onAction}
          onOpenChange={setDictionaryOpen}
          userId={user?.user_id || null}
        />
      )}

      {upgradeOpen && (
        <UpgradeModal open={upgradeOpen} onOpenChange={setUpgradeOpen} />
      )}
    </>
  );
});
