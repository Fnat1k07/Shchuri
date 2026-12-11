import re

from django.core.exceptions import ValidationError

# Лише літери (будь-якої мови); між частинами допустимі пробіл, дефіс або апостроф.
# Цифри, підкреслення та інші символи не дозволені.
NAME_PATTERN = re.compile(r"^[^\W\d_]+(?:[ '’ʼ\-][^\W\d_]+)*$")


def validate_person_name(value):
    value = (value or '').strip()
    if value and not NAME_PATTERN.fullmatch(value):
        raise ValidationError(
            "Може містити лише літери, пробіл, дефіс або апостроф (без цифр і спецсимволів)."
        )
