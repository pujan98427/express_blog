<script setup>
    import Button from "./Button.vue";
    
    const props = defineProps({
        imageIds: Array,
    });
    
    const emits = defineEmits(["deleteClicked", "deleteCancelled"]);
    </script>
    <template>
        <div class="fixed bottom-0 w-full left-[280px]">
            <div class="bg-white border-top border-base-20 shadow-4 space-x-4 px-8 py-4">
                <span
                    >{{ props.imageIds.length }} Item{{
                        props.imageIds.length > 1 ? "s" : ""
                    }}
                    Selected</span
                >
                <Button :danger="true" @click="$emit('deleteClicked')">
                    Delete
                </Button>
                <Button :outline="true" @click="$emit('deleteCancelled')">
                    Cancel
                </Button>
            </div>
        </div>
    </template>