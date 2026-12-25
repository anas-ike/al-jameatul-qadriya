import { trpc } from "@/lib/trpc";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { httpBatchLink } from "@trpc/client";
import { createRoot } from "react-dom/client";
import superjson from "superjson";
import App from "./App";
import "./design.css";

const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 60_000, refetchOnWindowFocus: false, retry: 0 } } });

queryClient.getQueryCache().subscribe(event => {
  if (event.type === "updated" && event.action.type === "error") {
    console.error("[API Query Error]", event.query.state.error);
  }
});

queryClient.getMutationCache().subscribe(event => {
  if (event.type === "updated" && event.action.type === "error") {
    console.error("[API Mutation Error]", event.mutation.state.error);
  }
});

const trpcClient = trpc.createClient({
  links: [
    httpBatchLink({
      url: "/api/trpc",
      transformer: superjson,
      fetch(input, init) {
        // Fail fast instead of spinning for minutes on a hung database:
        // a healthy query returns in seconds, so 15s is a fault, not a
        // slow page. Manual AbortController (not AbortSignal.timeout,
        // which older phone browsers lack) plus converting an abort into
        // a plain Error, so the query reaches a visible error state
        // instead of staying "pending" forever.
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 15_000);
        const parent = init?.signal;
        if (parent) {
          if (parent.aborted) controller.abort();
          else parent.addEventListener("abort", () => controller.abort(), { once: true });
        }
        return globalThis.fetch(input, {
          ...(init ?? {}),
          credentials: "include",
          signal: controller.signal,
        }).catch(error => {
          if (error?.name === "AbortError") throw new Error("Request timed out after 15 seconds — the server or database did not respond.");
          throw error;
        }).finally(() => clearTimeout(timer));
      },
    }),
  ],
});

createRoot(document.getElementById("root")!).render(
  <trpc.Provider client={trpcClient} queryClient={queryClient}>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </trpc.Provider>
);
