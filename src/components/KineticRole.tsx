"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

interface KineticRoleProps {
  roles: string[];
  intervalMs?: number;
}

export default function KineticRole({
  roles,
  intervalMs = 3200,
}: KineticRoleProps) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (roles.length <= 1) return;
    const id = setInterval(() => {
      setIndex((prev) => (prev + 1) % roles.length);
    }, intervalMs);
    return () => clearInterval(id);
  }, [roles.length, intervalMs]);

  return (
    <span className="relative inline-flex h-[1.35em] items-center overflow-hidden align-bottom">
      <AnimatePresence mode="wait">
        <motion.span
          key={roles[index]}
          initial={{ y: "90%", opacity: 0 }}
          animate={{ y: "0%", opacity: 1 }}
          exit={{ y: "-90%", opacity: 0 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="inline-block font-medium text-amber-800"
        >
          {roles[index]}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
