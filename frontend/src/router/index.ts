import { createRouter, createWebHistory } from 'vue-router'

import DossierView from '@/views/DossierView.vue'
import EvidenceView from '@/views/EvidenceView.vue'
import HandoverView from '@/views/HandoverView.vue'
import Overview from '@/views/Overview.vue'
import ReviewView from '@/views/ReviewView.vue'
import WorkbenchView from '@/views/WorkbenchView.vue'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'overview', component: Overview },
    { path: '/handover', name: 'handover', component: HandoverView },
    { path: '/dossier', name: 'dossier', component: DossierView },
    { path: '/review', name: 'review', component: ReviewView },
    { path: '/evidence', name: 'evidence', component: EvidenceView },
    { path: '/:moduleKey', name: 'module', component: WorkbenchView, props: true },
  ],
})

export default router
