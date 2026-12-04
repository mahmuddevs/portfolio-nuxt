<template>
  <div class="min-h-screen flex flex-col">
    <Header />
    <main class="overflow-x-clip flex-1">
      <slot />
    </main>
    <Footer />
  </div>
</template>
