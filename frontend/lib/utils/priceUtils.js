// utils/priceUtils.j
export const getPriceDetails = (item) => { //product or variant
    const { price, offerPrice } = item || {};

    if (!price) return null;

    const hasOffer = offerPrice && offerPrice < price;
    const discount = hasOffer
        ? Math.floor(((price - offerPrice) / price) * 100)
        : null;

    return {
        main: hasOffer ? offerPrice : price,
        original: hasOffer ? price : null,
        discount,
    };
};
