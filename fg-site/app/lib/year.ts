import { useSyncExternalStore } from 'react'

const never = () => () => {}

/** Current year. Hydrates with the year of the build (the one in the HTML), then updates: reading the clock during
 *  render broke hydration every January 1st until the next deploy. */
export const useYear = () => useSyncExternalStore(never, () => new Date().getFullYear(), () => __BUILD_YEAR__)
