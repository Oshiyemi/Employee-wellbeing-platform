import { AnimatePresence, motion } from "framer-motion";
import { useLocation } from "react-router-dom";
import type { PropsWithChildren } from "react";

export const PageTransition = ({ children }: PropsWithChildren) => {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={location.pathname}
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -14 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
};

