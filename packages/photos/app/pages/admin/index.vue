<script setup lang="ts">
import AdminLogin from '~/components/admin/AdminLogin.vue'
import PhotoAdmin from '~/components/admin/PhotoAdmin.vue'

definePageMeta({ layout: 'default' })

const { authenticated, mutating, error, refreshSession, login, clearError } = useAdminSession()
await refreshSession()

useSeoMeta({
  title: 'Photo Archive - Chris',
  description: 'Private photo archive',
  robots: 'noindex, nofollow',
})

onBeforeUnmount(clearError)
</script>

<template>
  <PhotoAdmin v-if="authenticated" />
  <AdminLogin v-else :loading="mutating" :error="error" @submit="login" />
</template>
