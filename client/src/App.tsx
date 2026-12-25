import { lazy, Suspense } from "react";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";

const AdminRoute = lazy(() => import("./pages/Admin"));
const NotFound = lazy(() => import("./pages/NotFound"));
const PublicSite = lazy(() => import("./pages/PublicSite"));

function Router() {
  return (
    <Suspense fallback={<div className="route-loading" role="status">Loading…</div>}>
      <Switch>
        <Route path="/admin/login" component={AdminRoute} />
        <Route path="/admin/:rest*" component={AdminRoute} />
        <Route path="/" component={PublicSite} />
        <Route path="/about" component={PublicSite} />
        <Route path="/education" component={PublicSite} />
        <Route path="/quran" component={PublicSite} />
        <Route path="/quran/:surah" component={PublicSite} />
        <Route path="/teachers" component={PublicSite} />
        <Route path="/events" component={PublicSite} />
        <Route path="/gallery" component={PublicSite} />
        <Route path="/live" component={PublicSite} />
        <Route path="/donate" component={PublicSite} />
        <Route path="/contact" component={PublicSite} />
        <Route path="/donation/success" component={PublicSite} />
        <Route path="/donation/cancelled" component={PublicSite} />
        <Route path="/404" component={NotFound} />
        <Route component={NotFound} />
      </Switch>
    </Suspense>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <Router />
    </ErrorBoundary>
  );
}
