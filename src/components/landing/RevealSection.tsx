import type {ReactNode} from 'react';
import {motion} from 'motion/react';

export interface RevealSectionProps {
  id?: string;
  'aria-labelledby'?: string;
  className?: string;
  children: ReactNode;
}

export function RevealSection({
  id,
  'aria-labelledby': ariaLabelledBy,
  className = '',
  children,
}: RevealSectionProps) {
  return (
    <motion.section
      id={id}
      aria-labelledby={ariaLabelledBy}
      initial={{opacity: 0, y: 8}}
      whileInView={{opacity: 1, y: 0}}
      viewport={{once: true, amount: 0.15}}
      transition={{duration: 0.18, ease: [0.16, 1, 0.3, 1]}}
      className={className}
    >
      {children}
    </motion.section>
  );
}
