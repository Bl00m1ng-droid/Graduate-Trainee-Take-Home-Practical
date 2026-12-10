export default function calculate_fee(amount){
    //converting to cents to avoid floating-point currency errors
    const amountCents = Math.round(amount * 100);
    if(amountCents < 1000 || amountCents > 100000){
        throw new Error("Amount must be between $10.00 and $1,000.00");
    }

    const fee = Math.round(amountCents * 0.03);
    return Math.max(fee,200) / 100;    //to return to USD from cents since $1 = 100cents
};

