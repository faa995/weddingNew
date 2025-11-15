import { useRef, ReactNode } from "react";
import { motion, useInView } from "framer-motion";

interface ScrollAnimatorProps {
  children: ReactNode;
  delay?: number;
}

export default function ScrollAnimator({ 
  children, 
  delay = 0.2 
}: ScrollAnimatorProps) {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true, amount: 0.2 });

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 20 }}
      animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
      transition={{ 
        duration: 0.8, 
        ease: "easeOut",
        delay
      }}
    >
      {children}
    </motion.div>
  );
}
