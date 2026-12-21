import { domAnimation, type FeatureBundle } from "motion/react";

// Módulo aparte para que LazyMotion lo cargue en diferido (chunk propio).
const features: FeatureBundle = domAnimation;
export default features;
