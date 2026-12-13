"""Pakistani number words, rounded to a whole rupee with commercial rounding."""

from decimal import ROUND_HALF_UP, Decimal

ONES = (
    "Zero One Two Three Four Five Six Seven Eight Nine Ten Eleven Twelve Thirteen Fourteen "
    "Fifteen Sixteen Seventeen Eighteen Nineteen"
).split()
TENS = "Zero Ten Twenty Thirty Forty Fifty Sixty Seventy Eighty Ninety".split()


def rupees_in_words(value):
    number = int(abs(Decimal(str(value))).quantize(Decimal("1"), rounding=ROUND_HALF_UP))

    def words(n):
        if n < 20:
            return ONES[n]
        if n < 100:
            return TENS[n // 10] + (" " + ONES[n % 10] if n % 10 else "")
        for size, label in ((10000000, "Crore"), (100000, "Lakh"), (1000, "Thousand"), (100, "Hundred")):
            if n >= size:
                return words(n // size) + " " + label + (" " + words(n % size) if n % size else "")
        return ""

    return words(number)
