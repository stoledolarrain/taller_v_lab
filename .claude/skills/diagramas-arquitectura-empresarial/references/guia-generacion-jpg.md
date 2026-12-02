# Guía de Generación y Exportación a JPG

Este documento detalla el procedimiento técnico para renderizar lienzos HTML/SVG a imágenes JPG de alta definición en la carpeta del proyecto.

---

## 🎯 Flujo de Trabajo para Nuevos Diagramas

1. **Creación del Proyecto**:
   - Se crea una subcarpeta dedicada en `02_Tecnologia_Operativa/proyectos/<nombre_proyecto>/`.
2. **Generación del Lienzo Arquitectónico (`diagrama_arquitectura.html`)**:
   - Se escribe el HTML5/SVG vectorial con los componentes específicos solicitados por el usuario.
3. **Exportación a JPG (`diagrama_arquitectura.jpg`)**:
   - Se captura el lienzo con una resolución mínima de 1920x1080 o 2560x1440 para garantizar que todos los textos, IPs, nombres de servidores y tablas de procesos sean perfectamente legibles.

---

## 📸 Métodos de Exportación a JPG

### Método 1: Playwright MCP (Nativo y Silencioso)
El agente utiliza las herramientas del servidor MCP de Playwright cargadas en la sesión:
1. `browser_navigate`: Abre el archivo local `file:///.../diagrama_arquitectura.html`.
2. `browser_resize`: Ajusta la ventana a 1920x1080 o superior.
3. `browser_take_screenshot`: Guarda directamente el archivo `.jpg` en la carpeta del proyecto.

### Método 2: Script Python de Renderizado (Con Aprobación del Usuario)
Si se desea automatizar la exportación por lotes, se puede generar un script Python en la carpeta del proyecto:

```python
import os
from playwright.sync_api import sync_playwright

def export_diagram_to_jpg(html_path: str, output_jpg_path: str):
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page(viewport={"width": 1920, "height": 1080}, device_scale_factor=2)
        page.goto(f"file:///{os.path.abspath(html_path)}")
        page.wait_for_timeout(1000)
        page.screenshot(path=output_jpg_path, type="jpeg", quality=95, full_page=True)
        browser.close()
        print(f"Diagrama exportado exitosamente en: {output_jpg_path}")

if __name__ == "__main__":
    export_diagram_to_jpg("diagrama_arquitectura.html", "diagrama_arquitectura.jpg")
```
*(Nota: Conforme a la política de GEMINI.md, la ejecución del script en terminal requiere confirmación del usuario).*
