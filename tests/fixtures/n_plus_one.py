from django.http import JsonResponse
from .models import Author, Book

def list_authors_with_books(request):
    authors = Author.objects.all()
    result = []
    for author in authors:
        books = Book.objects.filter(author=author)
        result.append({
            "name": author.name,
            "books": [{"title": b.title, "year": b.year} for b in books]
        })
    return JsonResponse({"authors": result})

def list_orders_with_items(request):
    orders = Order.objects.all()
    data = []
    for order in orders:
        items = OrderItem.objects.filter(order_id=order.id)
        total = sum(item.price * item.quantity for item in items)
        data.append({
            "order_id": order.id,
            "items": len(items),
            "total": total
        })
    return JsonResponse({"orders": data})
