# Capas de Arquitectura y Estilos Visuales

## Estructura de Capas (izquierda a derecha o bloques concentricos)
1. **Red Externa y Perimetro**: Acceso remoto (VPN/Zero Trust, proveedores, SaaS/Cloud) y enlaces Telco/ISP (dedicados, MPLS, SD-WAN, redundancia).
2. **Red Interna y Distribucion**: Acceso (estaciones, planta, sucursales, POS) y Core/Distribucion (switches core, VLANs segmentadas, enlaces inter-planta).
3. **Arquitectura y Computo**: Edge/Core Firewalls (NAT, DPI, IPs), clusteres HCI (VMware vSphere, Nutanix, Proxmox), sistemas Core/ERP (BD, Oracle EBS, SAP S/4HANA, middleware Digibee/MuleSoft/Kafka), OT/Industrial (PLC, IoT, SCADA) y SAN/Storage (Dell EMC, Pure Storage, NetApp).
4. **Servicio e Integracion**: Microservicios, APIs REST/SOAP, colas, ETLs y flujos codificados por color segun criticidad.
5. **Negocio y Procesos**: Matriz entre subsistemas tecnologicos y unidades operativas (cadena de suministro, produccion, logistica, facturacion).

## Paleta y Estilos
- **Contenedores de capa**: Bordes `dashed 2px` con titulo centrado en mayusculas (`CAPA DE ARQUITECTURA`, `CAPA DE SERVICIO`, `CAPA DE NEGOCIO`).
- **Nodos de red**: `border-radius: 8px`, sombra suave y color por rol (verde = servicios operativos, rojo = perimetros/firewalls, azul = almacenamiento/BD).
- **Tipografia**: `Segoe UI`, `Inter` o `Roboto` para titulos (`h2` negrita mayusculas); `Consolas` para etiquetas tecnicas.
