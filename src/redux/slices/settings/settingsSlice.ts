import { settingsThunk } from "@/redux/thunks/settingsThunk";
import { createSlice, PayloadAction } from "@reduxjs/toolkit";

export interface ISettings {
    isLoadingSettings: boolean;
    data: {
        id: string,
        settings: {
            banner: {
                text: string,
                // the stripe's colours from the admin (#rrggbb), when picked
                background?: string,
                color?: string
            },
            company: {
                town: string,
                emails: string[],
                phone: string,
                address: string
            },
            delivery: {
                cost: number,
                freeDeliveryLimit: number,
                // off: the delivery is always paid (missing: the limit applies)
                freeDeliveryEnabled?: boolean,
                // the couriers the customer picks from (Settings → Delivery)
                couriers?: {
                    id: string,
                    name: string,
                    price: number,
                    description: string,
                    logo: string,
                    active: boolean
                }[]
            },
            socialMedia?: {
                instagram?: string;
                facebook?: string;
                olx?: string;
            }
        },
        createdAt: string,
        updatedAt: string
    }
}

const initialState: ISettings = {
    isLoadingSettings: false,
    data: {
        id: '',
        settings: {
            banner: {
                text: ''
            },
            company: {
                town: '',
                emails: [],
                phone: '',
                address: ''
            },
            delivery: {
                cost: 10,
                freeDeliveryLimit: 100
            }
        },
        createdAt: '',
        updatedAt: ''
    },
};

const settingsSlice = createSlice({
    name: 'settingsSlice',
    initialState,
    reducers: {},
    extraReducers(builder) {
        builder.addCase(settingsThunk.pending, (state, actions) => {
        }),
            builder.addCase(settingsThunk.fulfilled, (state, actions: PayloadAction<ISettings['data'] | undefined>) => {
                if (actions.payload) {
                    state.data = actions.payload;
                }
            }),
            builder.addCase(settingsThunk.rejected, (state, actions) => {
            })
    },
})

// export const {} = settingsSlice.actions;

export default settingsSlice.reducer;