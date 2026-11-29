// The animation engine for framer-motion, loaded as its own chunk after the
// page is interactive (see MotionProvider). domMax includes layout animations,
// which the navbar's sliding active indicator (layoutId) needs.
export { domMax as default } from "framer-motion";
