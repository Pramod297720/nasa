// utils/priceUtils.j
export const getPriceDetails = (item) => { //product or variant
    const { price, comparePrice } = item || {};

    if (!price) return null;

    const hasOffer = comparePrice && comparePrice < price;
    const discount = hasOffer
        ? Math.floor(((price - comparePrice) / price) * 100)
        : null;

    return {
        main: hasOffer ? comparePrice : price,
        original: hasOffer ? price : null,
        discount,
    };
};
