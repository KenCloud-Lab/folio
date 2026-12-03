import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppStoreProvider } from './store/AppStore'
import { I18nProvider } from './i18n'
import { ToastProvider } from './components/ui'
import { SubscribeModalProvider } from './components/SubscribeDialog'
import { ReaderLayout, StudioLayout } from './components/Layouts'
import { DiscoverPage } from './pages/Discover'
import { FollowingPage } from './pages/Following'
import { SearchPage } from './pages/Search'
import { LibraryPage } from './pages/Library'
import { NotificationsPage } from './pages/Notifications'
import { PublisherPage } from './pages/Publisher'
import { ReaderPage } from './pages/Reader'
import { SettingsPage } from './pages/Settings'
import { NotFoundPage } from './pages/NotFound'
import { PreviewPage } from './pages/Preview'
import { StudioOverviewPage } from './pages/studio/Overview'
import { StudioRepositoriesPage } from './pages/studio/Repositories'
import { StudioRepositoryPage } from './pages/studio/RepositoryManage'
import { StudioSubscribersPage } from './pages/studio/Subscribers'
import { StudioEarningsPage } from './pages/studio/Earnings'
import { StudioPaymentsPage } from './pages/studio/Payments'

export default function App() {
  return (
    <BrowserRouter>
      <AppStoreProvider>
        <I18nProvider>
          <ToastProvider>
            <SubscribeModalProvider>
              <Routes>
                <Route element={<ReaderLayout />}>
                  <Route index element={<DiscoverPage />} />
                  <Route path="discover" element={<Navigate to="/" replace />} />
                  <Route path="following" element={<FollowingPage />} />
                  <Route path="search" element={<SearchPage />} />
                  <Route path="subscriptions" element={<LibraryPage />} />
                  <Route path="notifications" element={<NotificationsPage />} />
                  <Route path="publishers/:username" element={<PublisherPage />} />
                  <Route path="r/:slug" element={<ReaderPage />} />
                  <Route path="settings" element={<SettingsPage />} />
                </Route>
                <Route path="preview/:slug" element={<PreviewPage />} />
                <Route path="/studio" element={<StudioLayout />}>
                  <Route index element={<StudioOverviewPage />} />
                  <Route path="repositories" element={<StudioRepositoriesPage />} />
                  <Route path="repositories/:slug/:tab?" element={<StudioRepositoryPage />} />
                  <Route path="subscribers" element={<StudioSubscribersPage />} />
                  <Route path="earnings" element={<StudioEarningsPage />} />
                  <Route path="payments" element={<StudioPaymentsPage />} />
                </Route>
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </SubscribeModalProvider>
          </ToastProvider>
        </I18nProvider>
      </AppStoreProvider>
    </BrowserRouter>
  )
}
