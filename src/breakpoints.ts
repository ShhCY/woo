import { createSharedComposable, useBreakpoints } from "@vueuse/core";
export const useLayout = createSharedComposable(() => {
  const sizes = useBreakpoints({ tablet: 768, desktop: 1024 });
  return {
    mobile: sizes.smaller("tablet"),
    desktop: sizes.greaterOrEqual("desktop"),
  };
});
