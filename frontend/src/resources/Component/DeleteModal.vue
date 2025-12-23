<script setup>
    import CrossSvg from "@/resources/Svgs/CrossSvg.vue";
    import Button from "./Button.vue";
    import SpinnerSvg1 from "@/resources/Svgs/SpinnerSvg.vue";
    
    const props = defineProps({
        title: {
            type: String,
            required: false,
        },
        submitting: {
            type: Boolean,
            required: false,
            default() {
                return false;
            },
        },
    });
    const emits = defineEmits(["cancelDelete", "confirmDelete"]);
    </script>
    
    <template>
        <div class="fixed z-[9999] top-0 left-0 bottom-0 right-0">
            <div
                class="overlay absolute z-0 inset-0 bg-base-100 opacity-30"
                @click="emits('cancelDelete')"
            ></div>
            <div
                class="flex justify-center items-center h-full w-full p-4 delete-modal"
            >
                <div class="z-1 w-full max-w-[465px]">
                    <!-- 504 -->
                    <div class="bg-white relative rounded-2xl p-8">
                        <div class="flex items-center justify-between">
                            <h2 class="text-xl text-base-100">
                                Are you sure you want to delete?
                            </h2>
                            <button
                                class="text-alert-red hover:opacity-70"
                                @click="emits('cancelDelete')"
                            >
                                <CrossSvg />
                            </button>
                        </div>
                        <p class="mt-2 text-sm">
                            This action <b class="font-semibold">CANNOT</b> be
                            undone. It will permanently delete this from your site.
                        </p>
                        <div class="flex items-center justify-end mt-6 space-x-4">
                            <Button
                                class="inline-flex"
                                :danger="true"
                                :disabled="submitting"
                                @click="emits('confirmDelete')"
                                ><spinner-svg1
                                    v-if="submitting"
                                    class="mr-1 mt-0.5"
                                />Delete</Button
                            >
                            <Button :outline="true" @click="emits('cancelDelete')"
                                >Cancel</Button
                            >
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </template>
    <style scoped>
    .pulse-primary {
        -webkit-animation: pulse-shadow-primary 1.5s infinite;
    }
    @keyframes pulse-shadow-primary {
        0% {
            -moz-transform: scale(0.9);
            -ms-transform: scale(0.9);
            -webkit-transform: scale(0.9);
            transform: scale(0.9);
        }
        70% {
            -moz-transform: scale(1);
            -ms-transform: scale(1);
            -webkit-transform: scale(1);
            transform: scale(1);
            box-shadow: 0 0 0 20px #f3fafa;
        }
        100% {
            -moz-transform: scale(0.9);
            -ms-transform: scale(0.9);
            -webkit-transform: scale(0.9);
            transform: scale(0.9);
            box-shadow: 0 0 0 0 #e9f5f5;
        }
    }
    .pulse-alert {
        -webkit-animation: pulse-shadow-alert 1.5s infinite;
    }
    
    @keyframes pulse-shadow-alert {
        0% {
            -moz-transform: scale(0.9);
            -ms-transform: scale(0.9);
            -webkit-transform: scale(0.9);
            transform: scale(0.9);
        }
        70% {
            -moz-transform: scale(1);
            -ms-transform: scale(1);
            -webkit-transform: scale(1);
            transform: scale(1);
            box-shadow: 0 0 0 20px #fef2f2;
        }
        100% {
            -moz-transform: scale(0.9);
            -ms-transform: scale(0.9);
            -webkit-transform: scale(0.9);
            transform: scale(0.9);
            box-shadow: 0 0 0 0 #fee2e2;
        }
    }
    </style>