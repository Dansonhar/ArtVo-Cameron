/* ----- Astrobani peeks over the portals and waves when greeted ----- */
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { T, springSoft } from "../motion";
import { asset } from "../ui";

export function Mascot() {
  const [hello, setHello] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const greet = () => {
    setHello((n) => n + 1);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setHello(0), 2200);
  };
  return (
    <motion.button
      type="button"
      className="opening-mascot"
      aria-label="Say hello to Astrobani"
      onClick={greet}
      initial={{ opacity: 0, y: 90, rotate: 14 }}
      animate={{ opacity: 1, y: 0, rotate: -6 }}
      transition={{ type: "spring", stiffness: 150, damping: 13, delay: 1.45 }}
      whileHover={{ rotate: 0, scale: 1.05, transition: { duration: T.hover } }}
      whileTap={{ scale: 0.94, transition: { duration: T.tap } }}
    >
      <motion.img
        key={hello}
        src={asset("astrobani-hello-cut.webp")}
        alt=""
        width="528"
        height="794"
        animate={
          hello
            ? { rotate: [0, -12, 10, -7, 4, 0], y: [0, -10, 0, -4, 0, 0] }
            : undefined
        }
        transition={{ duration: 0.9, ease: "easeInOut" }}
      />
      <AnimatePresence>
        {hello > 0 && (
          <motion.span
            className="mascot-bubble"
            aria-hidden="true"
            initial={{ opacity: 0, scale: 0.5, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, transition: { duration: T.tap } }}
            transition={springSoft}
          >
            Dal-Bit!
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
}
