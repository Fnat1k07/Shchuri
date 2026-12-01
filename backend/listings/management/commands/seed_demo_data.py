
import os

from decimal import Decimal

from django.core.management.base import BaseCommand
from django.db import transaction

from users.models import User
from listings.models import Amenity, Listing


class Command(BaseCommand):
    help = "Create demonstration users, amenities and listings"

    @transaction.atomic
    def handle(self, *args, **options):
        self.stdout.write("Creating demonstration data...")

        demo_password = os.getenv("DEMO_USER_PASSWORD")

        owner, owner_created = User.objects.get_or_create(
            email="demo.owner@example.com",
            defaults={
                "first_name": "Demo",
                "last_name": "Owner",
                "phone": "+380501111111",
                "role": "owner",
                "is_active": True,
            },
        )

        tenant, tenant_created = User.objects.get_or_create(
            email="demo.tenant@example.com",
            defaults={
                "first_name": "Demo",
                "last_name": "Tenant",
                "phone": "+380502222222",
                "role": "tenant",
                "is_active": True,
            },
        )

        for user, created in (
            (owner, owner_created),
            (tenant, tenant_created),
        ):
            if created:
                if demo_password:
                    user.set_password(demo_password)
                else:
                    user.set_unusable_password()

                user.save(update_fields=["password"])

        amenities_data = [
            "Wi-Fi",
            "Кондиціонер",
            "Балкон",
            "Паркінг",
            "Пральна машина",
            "Меблі",
        ]

        amenities = {}

        for name in amenities_data:
            amenity, _ = Amenity.objects.get_or_create(name=name)
            amenities[name] = amenity

        listings_data = [
            {
                "title": "Затишна квартира в центрі Львова",
                "description": (
                    "Світла квартира з меблями та необхідною технікою. "
                    "Зручне розташування поблизу центру міста."
                ),
                "price": Decimal("15000.00"),
                "property_type": "apartment",
                "rooms": 2,
                "area": Decimal("55.0"),
                "city": "Львів",
                "district": "Галицький",
                "address": "вул. Дорошенка, 10",
                "latitude": Decimal("49.840000"),
                "longitude": Decimal("24.029000"),
                "amenities": ["Wi-Fi", "Балкон", "Меблі"],
            },
            {
                "title": "Сучасна квартира біля парку",
                "description": (
                    "Комфортна квартира з кондиціонером, "
                    "пральною машиною та балконом."
                ),
                "price": Decimal("18000.00"),
                "property_type": "apartment",
                "rooms": 2,
                "area": Decimal("62.0"),
                "city": "Львів",
                "district": "Франківський",
                "address": "вул. Наукова, 20",
                "latitude": Decimal("49.808000"),
                "longitude": Decimal("24.010000"),
                "amenities": [
                    "Wi-Fi",
                    "Кондиціонер",
                    "Балкон",
                    "Пральна машина",
                ],
            },
            {
                "title": "Невелика квартира в Києві",
                "description": (
                    "Практична квартира для однієї людини "
                    "або пари. Є меблі та Wi-Fi."
                ),
                "price": Decimal("12000.00"),
                "property_type": "apartment",
                "rooms": 1,
                "area": Decimal("38.0"),
                "city": "Київ",
                "district": "Шевченківський",
                "address": "вул. Січових Стрільців, 15",
                "latitude": None,
                "longitude": None,
                "amenities": ["Wi-Fi", "Меблі"],
            },
            {
                "title": "Простора кімната в Одесі",
                "description": (
                    "Окрема кімната у квартирі. "
                    "Підійде для студента або однієї людини."
                ),
                "price": Decimal("6000.00"),
                "property_type": "room",
                "rooms": 1,
                "area": Decimal("20.0"),
                "city": "Одеса",
                "district": "Приморський",
                "address": "вул. Канатна, 25",
                "latitude": None,
                "longitude": None,
                "amenities": ["Wi-Fi", "Меблі"],
            },
        ]

        for data in listings_data:
            amenity_names = data.pop("amenities")

            listing, created = Listing.objects.update_or_create(
                owner=owner,
                title=data["title"],
                defaults={
                    **data,
                    "status": Listing.Status.PUBLISHED,
                },
            )

            listing.amenities.set(
                [amenities[name] for name in amenity_names]
            )

            action = "Created" if created else "Updated"
            self.stdout.write(f"{action}: {listing.title}")

        self.stdout.write("")
        self.stdout.write(
            self.style.SUCCESS("Demonstration data is ready!")
        )
        self.stdout.write(f"Owner: {owner.email}")
        self.stdout.write(f"Tenant: {tenant.email}")
        self.stdout.write(f"Listings: {Listing.objects.filter(owner=owner).count()}")
        self.stdout.write(f"Amenities: {Amenity.objects.count()}")

        if not demo_password:
            self.stdout.write(
                self.style.WARNING(
                    "DEMO_USER_PASSWORD was not set. "
                    "New demo users have unusable passwords."
                )
            )
