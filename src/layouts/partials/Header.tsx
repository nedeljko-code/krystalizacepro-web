"use client";

import CustomButton from "@/components/CustomButton";
import Logo from "@/components/Logo";
import config from "@/config/config.json";
import menu from "@/config/menu.json";
import DynamicIcon from "@/helpers/DynamicIcon";
import LanguageSwitcher from "@/layouts/components/LanguageSwitcher";
import { markdownify } from "@/lib/utils/textConverter";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

type Locale = "cs" | "en" | "de" | "sk" | "mk";

type LocalizedText = Record<Locale, string>;

export interface ChildNavigationLink {
  name: string | LocalizedText;
  url: string;
}

export interface NavigationLink {
  name: string | LocalizedText;
  url: string;
  hasChildren?: boolean;
  children?: ChildNavigationLink[];
}

const locales: Locale[] = ["cs", "en", "de", "sk", "mk"];

const Header = () => {
  const { main }: { main: NavigationLink[] } = menu;
  const { navigation_button, notification } = config;
  const sticky_header = config.settings?.sticky_header;

  const pathname = usePathname();
  const router = useRouter();

  const pathLocale = pathname.split("/")[1] as Locale;
  const locale: Locale = locales.includes(pathLocale) ? pathLocale : "cs";
  const navigationButtonLabelClass =
    locale === "cs" ? "[&>span]:normal-case" : "";

  const isHome = /^\/(cs|en|de|sk|mk)\/?$/.test(pathname);

  const [isScrolled, setIsScrolled] = useState(false);
  const headerRef = useRef<HTMLElement>(null);

  const hideNavigationButton =
    isHome || pathname === `/${locale}/appointment`;

  const getLabel = (name: string | LocalizedText) =>
    typeof name === "string" ? name : name[locale];

  const getLocalizedUrl = (url: string) => {
    if (
      url.startsWith("http://") ||
      url.startsWith("https://") ||
      url.startsWith("mailto:") ||
      url.startsWith("tel:")
    ) {
      return url;
    }

    return `/${locale}/${url.replace(/^\/+/, "")}`;
  };

  const changeLanguage = (newLocale: Locale) => {
    const segments = pathname.split("/");

    segments[1] = newLocale;

    const newPath = segments.join("/") || `/${newLocale}`;

    const navToggle = document.getElementById(
      "nav-toggle",
    ) as HTMLInputElement | null;

    if (navToggle) {
      navToggle.checked = false;
    }

    router.push(newPath);
  };

  useEffect(() => {
    const header = headerRef.current;
    if (!header) return;

    let lastScroll = window.scrollY;
    let sticky = false;
    let hovering = false;
    let nearTop = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const clearTimer = () => clearTimeout(timer);
    const reveal = () => header.classList.remove("header-auto-hidden");
    const interacting = () =>
      hovering || nearTop || header.contains(document.activeElement) ||
      !!header.querySelector('#nav-toggle:checked, [aria-expanded="true"]');

    const scheduleHide = () => {
      clearTimer();
      if (!sticky) return;
      timer = setTimeout(() => {
        if (!interacting()) header.classList.add("header-auto-hidden");
      }, 3000);
    };

    const onScroll = () => {
      // This handler also runs on resize; discard mobile-only menu state on desktop.
      if (window.matchMedia("(min-width: 64rem)").matches) {
        const navToggle = header.querySelector<HTMLInputElement>("#nav-toggle");
        if (navToggle) navToggle.checked = false;
      }
      const currentScroll = Math.max(0, window.scrollY);
      const nextSticky = !!sticky_header && currentScroll > window.innerHeight;
      setIsScrolled(nextSticky);
      if (nextSticky !== sticky) {
        sticky = nextSticky;
        header.classList.toggle("header-reveal", sticky);
        header.classList.toggle("absolute", !sticky);
        reveal();
      }
      if (!sticky || currentScroll < lastScroll || interacting()) reveal();
      lastScroll = currentScroll;
      scheduleHide();
    };
    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const wasNearTop = nearTop;
      nearTop = event.clientY <= 40;
      if (nearTop) {
        reveal();
        clearTimer();
      } else if (wasNearTop) scheduleHide();
    };
    const onPointerEnter = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      hovering = true;
      reveal();
      clearTimer();
    };
    const onPointerLeave = () => {
      hovering = false;
      scheduleHide();
    };
    const onInteraction = () => {
      reveal();
      scheduleHide();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      // Restore navigation before the browser chooses the next Tab target.
      if (event.key === "Tab") onInteraction();
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("keydown", onKeyDown, true);
    header.addEventListener("pointerenter", onPointerEnter);
    header.addEventListener("pointerleave", onPointerLeave);
    header.addEventListener("focusin", onInteraction);
    header.addEventListener("focusout", scheduleHide);
    header.addEventListener("click", onInteraction);
    header.addEventListener("change", onInteraction);
    onScroll();

    return () => {
      clearTimer();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("keydown", onKeyDown, true);
      header.removeEventListener("pointerenter", onPointerEnter);
      header.removeEventListener("pointerleave", onPointerLeave);
      header.removeEventListener("focusin", onInteraction);
      header.removeEventListener("focusout", scheduleHide);
      header.removeEventListener("click", onInteraction);
      header.removeEventListener("change", onInteraction);
      header.classList.remove("header-reveal", "header-auto-hidden");
      header.classList.add("absolute");
    };
  }, [pathname, sticky_header]);

  return (
    <>
      <div
        className="hidden absolute top-0 z-20 flex flex-col sm:flex-row justify-center items-center gap-4.5 w-full bg-primary py-2"
        data-aos="fade-down-sm"
      >
        <p
          className="text-text-light/80 text-base-sm"
          dangerouslySetInnerHTML={markdownify(notification.message)}
        />

        <a
          href={notification.link}
          className="text-text-light flex items-center"
        >
          <DynamicIcon icon={notification.icon} className="mr-2.5" />
          {notification.label}
        </a>
      </div>

      <header ref={headerRef} className="header z-50 absolute top-26 sm:top-12">
        <nav className="navbar mx-auto max-w-[1356px]! px-[30px]">
          <div
            className="order-0 flex shrink-0 items-center rounded-sm bg-white px-2 py-1"
            style={{ scale: "0.72", transformOrigin: "center" }}
            data-aos="zoom-in"
            data-aos-delay="20"
          >
            <Logo locale={locale} />
          </div>

          <div className="flex items-center gap-4.5">
            {navigation_button.enable && !hideNavigationButton && (
              <CustomButton
                link={getLocalizedUrl(navigation_button.link)}
                label={navigation_button.label[locale]}
                type="btn-sm"
                className={`order-1 hidden lg:hidden! sm:inline-block ${navigationButtonLabelClass}`}
                data_aos="zoom-in-sm"
              />
            )}

            <input id="nav-toggle" type="checkbox" className="peer sr-only lg:hidden" aria-label="Toggle navigation" aria-controls="nav-menu" />

            <label
              htmlFor="nav-toggle"
              className="order-3 peer-focus-visible:outline peer-focus-visible:outline-2 cursor-pointer flex items-center lg:hidden text-text lg:order-1 bg-primary p-2 rounded"
            >
              <svg
                id="show-button"
                className="h-5 fill-text-light block"
                viewBox="0 0 20 20"
              >
                <title>Menu Open</title>
                <path d="M0 3h20v2H0V3z m0 6h20v2H0V9z m0 6h20v2H0V0z"></path>
              </svg>

              <svg
                id="hide-button"
                className="h-5 fill-text-light hidden"
                viewBox="0 0 20 20"
              >
                <title>Menu Close</title>
                <polygon
                  points="11 9 22 9 22 11 11 11 11 22 9 22 9 11 -2 11 -2 9 9 9 9 -2 11 -2"
                  transform="rotate(45 10 10)"
                ></polygon>
              </svg>
            </label>

            <ul id="nav-menu" className="navbar-nav">
              {main.map((menuItem, i: number) => (
                <li
                  key={menuItem.url}
                  className="nav-item"
                  data-aos="fade-up-sm"
                  data-aos-delay={100 + i * 50}
                >
                  <a
                    href={getLocalizedUrl(menuItem.url)}
                    className={`nav-link text-base-lg ${
                      isHome || isScrolled
                        ? "text-text lg:text-white"
                        : "text-text"
                    }`}
                  >
                    {getLabel(menuItem.name)}
                  </a>
                </li>
              ))}

              {/* MOBILE LANGUAGE SWITCHER */}
              <li className="nav-item lg:hidden">
                <div className="flex gap-4 px-4 py-3">
                  {locales.map((lang) => (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => changeLanguage(lang)}
                      className={`text-base ${
                        locale === lang
                          ? "font-semibold text-primary"
                          : "text-text"
                      }`}
                    >
                      {lang === "cs" ? "CZ" : lang.toUpperCase()}
                    </button>
                  ))}
                </div>
              </li>
            </ul>
          </div>

          <LanguageSwitcher light={isHome || isScrolled} />

          {navigation_button.enable && !hideNavigationButton && (
            <CustomButton
              link={getLocalizedUrl(navigation_button.link)}
              label={navigation_button.label[locale]}
              type="btn-sm"
              className={`order-1 hidden lg:inline-block! ${navigationButtonLabelClass}`}
              data_aos="zoom-in-sm"
            />
          )}
        </nav>
      </header>
    </>
  );
};

export default Header;