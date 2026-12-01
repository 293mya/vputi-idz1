"""Creates anonymised boarding-pass PDFs used for manual and OCR checks."""

from pathlib import Path

from reportlab.lib.colors import HexColor, white
from reportlab.lib.pagesizes import A4
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas

ROOT = Path(__file__).resolve().parent.parent
OUTPUT = ROOT / 'output' / 'pdf'
FONT_PATH = '/System/Library/Fonts/Supplemental/Verdana.ttf'

pdfmetrics.registerFont(TTFont('Ticket', FONT_PATH))


def text(canvas, value, x, y, size=11, color=HexColor('#11233c'), bold=False):
    canvas.setFillColor(color)
    canvas.setFont('Ticket', size)
    canvas.drawString(x, y, value)


def label(canvas, value, x, y, color=HexColor('#6c7c91')):
    text(canvas, value.upper(), x, y, 7, color)


def qr_pattern(canvas, x, y, color):
    cells = [
        (0, 0), (1, 0), (3, 0), (5, 0), (0, 1), (2, 1), (4, 1),
        (1, 2), (2, 2), (5, 2), (0, 3), (3, 3), (4, 3), (5, 3),
        (0, 4), (2, 4), (4, 4), (1, 5), (3, 5), (5, 5),
    ]
    canvas.setFillColor(color)
    for column, row in cells:
        canvas.rect(x + column * 5, y + row * 5, 4, 4, stroke=0, fill=1)


def draw_ticket(ticket):
    canvas = Canvas(str(OUTPUT / ticket['filename']), pagesize=A4)
    width, height = A4
    accent = HexColor(ticket['accent'])
    dark = HexColor(ticket['dark'])

    canvas.setFillColor(HexColor(ticket['paper']))
    canvas.rect(0, 0, width, height, stroke=0, fill=1)
    canvas.setFillColor(accent)
    canvas.rect(0, height - 142, width, 142, stroke=0, fill=1)
    canvas.setFillColor(white)
    canvas.circle(66, height - 72, 26, stroke=0, fill=1)
    text(canvas, ticket['mark'], 55, height - 79, 18, accent)
    text(canvas, ticket['carrier'], 108, height - 62, 18, white)
    text(canvas, ticket['tagline'], 108, height - 83, 9, HexColor('#e9f1ff'))
    text(canvas, 'DEMO BOARDING PASS - NOT VALID FOR TRAVEL', 38, height - 121, 8, HexColor('#e9f1ff'))

    text(canvas, ticket['title'], 38, height - 182, 20, dark)
    text(canvas, ticket['subtitle'], 38, height - 204, 9, HexColor('#63738a'))

    top = height - 258
    label(canvas, 'Departure', 40, top)
    label(canvas, 'Arrival', 353, top)
    text(canvas, ticket['origin_code'], 40, top - 47, 39, dark)
    text(canvas, ticket['destination_code'], 353, top - 47, 39, dark)
    text(canvas, ticket['origin_city'], 42, top - 66, 10, HexColor('#53667e'))
    text(canvas, ticket['destination_city'], 355, top - 66, 10, HexColor('#53667e'))
    canvas.setStrokeColor(accent)
    canvas.setLineWidth(2)
    canvas.line(157, top - 29, 332, top - 29)
    canvas.setFillColor(accent)
    canvas.circle(245, top - 29, 5, stroke=0, fill=1)

    canvas.setFillColor(white)
    canvas.roundRect(38, height - 475, width - 76, 142, 18, stroke=0, fill=1)
    canvas.setStrokeColor(HexColor('#dbe5ef'))
    canvas.roundRect(38, height - 475, width - 76, 142, 18, stroke=1, fill=0)
    columns = [
        ('DATE', ticket['date'], 58, height - 374),
        ('ВЫЛЕТ', ticket['departure'], 185, height - 374),
        ('ПРИБЫТИЕ', ticket['arrival'], 298, height - 374),
        ('FLIGHT', ticket['flight'], 422, height - 374),
        ('TERMINAL', ticket['terminal'], 58, height - 438),
        ('GATE', ticket['gate'], 185, height - 438),
        ('SEAT', ticket['seat'], 298, height - 438),
        ('CLASS', ticket['cabin'], 422, height - 438),
    ]
    for heading, value, x, y in columns:
        label(canvas, heading, x, y)
        text(canvas, value, x, y - 22, 14, dark)

    text(canvas, f'ДАТА ПРИБЫТИЯ {ticket["arrival_date"]}', 40, height - 504, 10, HexColor('#445a72'))
    text(canvas, f'Маршрут: {ticket["origin_city"]} - {ticket["destination_city"]}', 40, height - 527, 10, HexColor('#445a72'))
    text(canvas, f'РЕЙС {ticket["flight"]}   ТЕРМИНАЛ {ticket["terminal"]}', 40, height - 550, 10, HexColor('#445a72'))

    canvas.setDash(3, 4)
    canvas.setStrokeColor(HexColor('#afbecd'))
    canvas.line(38, height - 583, width - 38, height - 583)
    canvas.setDash()
    qr_pattern(canvas, 42, height - 674, dark)
    text(canvas, 'TEST PASSENGER', 88, height - 621, 12, dark)
    text(canvas, 'Тестовый билет: не содержит персональных данных.', 88, height - 643, 9, HexColor('#63738a'))
    text(canvas, 'Используйте только для проверки приложения «впути».', 88, height - 661, 9, HexColor('#63738a'))
    text(canvas, ticket['footer'], 38, 42, 8, HexColor('#77879b'))
    canvas.save()


OUTPUT.mkdir(parents=True, exist_ok=True)

for ticket in [
    {
        'filename': 'demo-ticket-northstar-jfk-lhr.pdf', 'carrier': 'Northstar Air', 'mark': 'N',
        'tagline': 'Bright routes across the Atlantic', 'title': 'Your Atlantic connection', 'subtitle': 'A clean, classic boarding pass',
        'origin_code': 'JFK', 'destination_code': 'LHR', 'origin_city': 'New York', 'destination_city': 'London',
        'date': '14 января 2027', 'departure': '21:40', 'arrival': '09:45', 'arrival_date': '15 января 2027',
        'flight': 'NS 104', 'terminal': '4', 'gate': 'B26', 'seat': '18A', 'cabin': 'ECONOMY',
        'accent': '#154d8b', 'dark': '#102f54', 'paper': '#f4f8fd', 'footer': 'Northstar Air · DEMO DOCUMENT · JFK -> LHR',
    },
    {
        'filename': 'demo-ticket-sakura-nrt-syd.pdf', 'carrier': 'Sakura Pacific', 'mark': 'S',
        'tagline': 'A calm way to cross the Pacific', 'title': 'Pacific departure', 'subtitle': 'Minimal card layout with a warm palette',
        'origin_code': 'NRT', 'destination_code': 'SYD', 'origin_city': 'Tokyo', 'destination_city': 'Sydney',
        'date': '22 февраля 2027', 'departure': '19:15', 'arrival': '07:55', 'arrival_date': '23 февраля 2027',
        'flight': 'SP 718', 'terminal': '1', 'gate': '36', 'seat': '7K', 'cabin': 'PREMIUM',
        'accent': '#b24662', 'dark': '#5a1d31', 'paper': '#fff7f8', 'footer': 'Sakura Pacific · DEMO DOCUMENT · NRT -> SYD',
    },
    {
        'filename': 'demo-ticket-desert-dxb-bcn.pdf', 'carrier': 'Desert Wings', 'mark': 'D',
        'tagline': 'Sunset to the Mediterranean', 'title': 'Mediterranean bound', 'subtitle': 'Bold travel pass with a warm contrast',
        'origin_code': 'DXB', 'destination_code': 'BCN', 'origin_city': 'Dubai', 'destination_city': 'Barcelona',
        'date': '3 марта 2027', 'departure': '08:20', 'arrival': '13:45', 'arrival_date': '3 марта 2027',
        'flight': 'DW 312', 'terminal': '3', 'gate': 'A14', 'seat': '22F', 'cabin': 'FLEX',
        'accent': '#d26c23', 'dark': '#60330f', 'paper': '#fff9f1', 'footer': 'Desert Wings · DEMO DOCUMENT · DXB -> BCN',
    },
]:
    draw_ticket(ticket)
