<template>
  <div class="min-h-screen flex flex-col">
    <Header />
    <main class="overflow-x-hidden flex-1">
      <slot />
    </main>
    <Footer />
  </div>
</template>
