from .models import Event, Registration
from django.http import JsonResponse
import json
from django.utils.dateparse import parse_datetime
from django.views.decorators.http import require_GET, require_http_methods, require_POST

from users.permissions import staff_required

# biar gampang dh 
def format_rupiah(value):
    try:
        return f"Rp{int(value):,}".replace(",", ".")
    except:
        return "Rp0"

# BUILD EVENT
def build_event(request, e, registered_event_ids=None):
    is_registered = False
    if request.user.is_authenticated and registered_event_ids is not None:
        is_registered = e.id_event in registered_event_ids

    return {
        "id": e.id_event,
        "title": e.event_name,
        "date": e.event_date.strftime("%b %d, %Y"),
        "raw_date": e.event_date.isoformat(),
        "location_link": e.location_link,
        "location": e.location,
        "category": e.category or "",
        "image": request.build_absolute_uri(e.event_img.url) if e.event_img else "",
        "certificate_link": e.certificate_link or "",
        "price": {
            "member": format_rupiah(e.member_price),
            "nonMember": format_rupiah(e.nonmember_price),
        },
        "raw_member_price": int(e.member_price) if e.member_price else 0,
        "raw_nonmember_price": int(e.nonmember_price) if e.nonmember_price else 0,
        "description": e.description or "",
        "is_registered": is_registered
    }

# READ ALL + CREATE EVENT
@require_http_methods(["GET", "POST"])
def event_list(request):
    if request.method == "GET":
        events = Event.objects.all().only(
            "id_event", "event_name", "event_date",
            "location", "location_link", "category",
            "event_img", "certificate_link",
            "member_price", "nonmember_price",
            "description"
        )
        registered_event_ids = set()
        if request.user.is_authenticated:
            registered_event_ids = set(
                Registration.objects.filter(id_user=request.user, paid=True)
                .values_list("id_event__id_event", flat=True)
            )

        return JsonResponse([
            build_event(request, e, registered_event_ids)
            for e in events
        ], safe=False)

    denied = staff_required(request)
    if denied:
        return denied

    event_img = request.FILES.get("event_img")
    if event_img:
        from django.core.exceptions import ValidationError
        from config.file_compression import compress_and_validate_file
        try:
            event_img = compress_and_validate_file(event_img)
        except ValidationError as exc:
            return JsonResponse({"error": exc.message}, status=400)

    e = Event.objects.create(
            event_name=request.POST.get("event_name"),
            event_date=request.POST.get("event_date"),
            description=request.POST.get("description", ""),
            member_price=request.POST.get("member_price", 0),
            nonmember_price=request.POST.get("nonmember_price", 0),
            location=request.POST.get("location", ""),
            category=request.POST.get("category", ""),
            location_link=request.POST.get("location_link", ""),
            certificate_link=request.POST.get("certificate_link", ""),
    )

    if event_img:
        e.event_img = event_img
        e.save()

    return JsonResponse({"id": e.id_event, "message": "created"}, status=201)

# UPDATE + DELETE EVENT
@require_http_methods(["GET", "POST", "DELETE"])
def event_detail(request, id):
    try:
        e = Event.objects.get(id_event=id)
    except Event.DoesNotExist:
        return JsonResponse({"error": "Not found"}, status=404)

    if request.method == "GET":
        registered_event_ids = set()
        if request.user.is_authenticated:
            registered_event_ids = set(
                Registration.objects.filter(id_user=request.user, paid=True)
                .values_list("id_event__id_event", flat=True)
            )
        return JsonResponse(build_event(request, e, registered_event_ids))

    denied = staff_required(request)
    if denied:
        return denied

    if request.method == "POST":
        try:
            e.event_name      = request.POST.get("event_name") or e.event_name
            e.member_price    = request.POST.get("member_price") or e.member_price
            e.nonmember_price = request.POST.get("nonmember_price") or e.nonmember_price
            e.description = request.POST.get("description") if request.POST.get("description") is not None else e.description
            e.location    = request.POST.get("location") if request.POST.get("location") is not None else e.location
            e.category    = request.POST.get("category") if request.POST.get("category") is not None else e.category
            loc  = request.POST.get("location_link")
            e.location_link = loc if loc is not None else e.location_link
            cert = request.POST.get("certificate_link")
            e.certificate_link = cert if cert is not None else e.certificate_link

            event_date_str = request.POST.get("event_date")
            if event_date_str:
                parsed = parse_datetime(event_date_str)
                if parsed:
                    e.event_date = parsed

            if request.FILES.get("event_img"):
                from django.core.exceptions import ValidationError
                from config.file_compression import compress_and_validate_file
                try:
                    e.event_img = compress_and_validate_file(request.FILES["event_img"])
                except ValidationError as exc:
                    return JsonResponse({"error": exc.message}, status=400)

            e.save()
            return JsonResponse(build_event(request, e))

        except Exception as ex:
            import traceback
            return JsonResponse({"error": str(ex), "trace": traceback.format_exc()}, status=400)

    if request.method == "DELETE":
        e.delete()
        return JsonResponse({"message": "deleted"})

# CREATE REGISTRASI
@require_http_methods(["GET", "POST"])
def event_register(request, id):
    if not request.user.is_authenticated:
        return JsonResponse({"error": "Login terlebih dulu"}, status=401)

    user = request.user

    try:
        event = Event.objects.get(id_event=id)
    except Event.DoesNotExist:
        return JsonResponse({"error": "Event tidak ditemukan"}, status=404)

    # Only block if user has a PAID registration (ignore stale unpaid from failed payments)
    if Registration.objects.filter(id_user=user, id_event=event, paid=True).exists():
        return JsonResponse({"error": "Kamu sudah terdaftar"}, status=400)

    if request.method == "GET":
        return JsonResponse({
            "full_name": user.full_name,
            "email": user.email,
            "phone": user.phone_number,
            "institution": user.institution,
            "address": user.address
        })

    if request.method == "POST":
        reg = Registration.objects.create(
            id_user=user,
            id_event=event,
            paid=False
        )

        return JsonResponse({
            "message": "Berhasil daftar",
            "registration_id": reg.id_event_registration
        }, status=201)

    return JsonResponse({"error": "Method not allowed"}, status=405)

# READ SEMUA REGISTRASI (ADMIN)
@require_GET
def get_participants(request):
    denied = staff_required(request)
    if denied:
        return denied

    registrations = Registration.objects.filter(paid=True).select_related('id_user', 'id_event').only(
        'id_event_registration', 'is_attended', 'registered_at',
        'id_user__full_name', 'id_user__email',
        'id_event__id_event', 'id_event__event_name'
    )

    data = [
        {
            "id": r.id_event_registration,
            "name": r.id_user.full_name,
            "email": r.id_user.email,
            "eventId": r.id_event.id_event,
            "eventName": r.id_event.event_name,
            "date": r.registered_at.strftime("%Y-%m-%d"),
            "status": "Hadir" if r.is_attended else "Tidak Hadir"
        }
        for r in registrations
    ]

    return JsonResponse(data, safe=False)

# UPDATE PRESENSI
@require_POST
def update_attendance(request, id):
    denied = staff_required(request)
    if denied:
        return denied

    body = json.loads(request.body)

    reg = Registration.objects.only('id_event_registration', 'is_attended').get(id_event_registration=id)
    reg.is_attended = body.get("status") == "Hadir"
    reg.save()

    return JsonResponse({"message": "updated"})


# EVENT HISTORY
@require_GET
def my_events(request):
    if not request.user.is_authenticated:
        return JsonResponse({"error": "Login terlebih dahulu"}, status=401)

    registrations = Registration.objects.filter(
        id_user=request.user, paid=True
    ).select_related('id_event').only(
        'id_event__id_event', 'id_event__event_name', 'id_event__event_date',
        'id_event__location', 'id_event__location_link', 'id_event__certificate_link',
        'id_event__description', 'registered_at'
    )

    data = [
        {
            "id": r.id_event.id_event,
            "title": r.id_event.event_name,
            "date": r.id_event.event_date.strftime("%b %d, %Y"),
            "raw_date": r.id_event.event_date.isoformat(),
            "location": r.id_event.location or "TBA",
            "location_link": r.id_event.location_link or "",
            "certificate_link": r.id_event.certificate_link or "",
            "registered_at": r.registered_at.strftime("%b %d, %Y"),
            "description": r.id_event.description or "",
        }
        for r in registrations
    ]

    return JsonResponse(data, safe=False)
