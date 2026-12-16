import { useEffect, useLayoutEffect } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

/**
 * Every new page opens at the top.
 * - New navigation (link click, navigate()): jump to the top.
 * - Browser back/forward (POP): left to the browser so the reader returns
 *   to where they were.
 * - Links with a #hash (e.g. /customer-support#faq): the page scrolls to the
 *   target itself.
 */
const ScrollToTop = () => {
  const { pathname, search, hash } = useLocation();
  const navType = useNavigationType();

  useEffect(() => {
    if ("scrollRestoration" in window.history) window.history.scrollRestoration = "auto";
  }, []);

  useLayoutEffect(() => {
    if (navType === "POP" || hash) return;
    window.scrollTo({ top: 0, left: 0, behavior: "instant" as ScrollBehavior });
  }, [pathname, search, hash, navType]);

  return null;
};

export default ScrollToTop;
