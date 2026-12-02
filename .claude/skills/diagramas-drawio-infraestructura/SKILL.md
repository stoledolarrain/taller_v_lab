---
name: diagramas-drawio-infraestructura
description: >-
  Use this skill when the user asks to design, diagram, generate, or export high-level infrastructure architectures, network topologies, multi-tier maps, hybrid cloud / M365 integrations using Draw.io (.drawio) format or architectural specifications.
---

# Diagramado de Infraestructuras de Alto Nivel con Draw.io

Esta habilidad está especializada en la conceptualización, diseño y generación de diagramas de arquitectura de infraestructura y redes en formato nativo **Draw.io (`.drawio` / XML mxGraph)** y especificaciones técnicas asociadas.

## Estructura de Capas de Infraestructura

Los diagramas se diseñan organizados por zonas de confianza, capas lógicas o bloques funcionales:

1. **Capa Externa / Conectividad Perimetral**:
   - Usuarios remotos (VPN Zero Trust, GlobalProtect, OpenVPN).
   - Enlaces WAN / Internet / ISPs redundantes (MPLS, SD-WAN, enlaces dedicados).
   - Servicios Cloud externos y SaaS.
2. **Perímetro de Seguridad (Edge & DMZ)**:
   - Firewalls de borde (Next-Generation Firewalls como Fortinet, Palo Alto, pfSense).
   - Zonas desmilitarizadas (DMZ) para servidores públicos, balanceadores de carga (Nginx, HAProxy) y proxies inversos.
3. **Capa Interna de Red y Distribución**:
   - Core Switches y Switches de Distribución.
   - Segmentación en VLANs (Gestión, Servidores, Usuarios, VoIP, IoT/OT, WiFi).
   - Servicios de infraestructura de red: Active Directory, DNS, DHCP, NTP.
4. **Capa de Cómputo, Virtualización y Almacenamiento**:
   - Hipervisores (VMware vSphere/ESXi, Proxmox VE, Hyper-V, Nutanix).
   - Almacenamiento SAN/NAS/iSCSI (Dell EMC, Synology, TrueNAS).
   - Servidores de aplicaciones y bases de datos principales.
5. **Capa Cloud & Entorno Corporativo M365**:
   - Nube Pública: AWS (VPC, Subnets, EKS, EC2) / Azure (VNet, Spoke/Hub, AKS).
   - M365: Entra ID (identidad híbrida con Entra Connect), Power Platform (Power Apps, Power Automate), SharePoint Online, Exchange Online.

## Formato y Generación de Archivos `.drawio`

Draw.io utiliza un esquema XML basado en mxGraph. La habilidad genera el archivo `.drawio` con estructura sintácticamente válida:

```xml
<mxfile host="app.diagrams.net" modified="2026-11-24T00:00:00.000Z" agent="AntiGravity" version="24.0.0" type="device">
  <diagram id="infra-architecture-01" name="Arquitectura de Infraestructura">
    <mxGraphModel dx="1422" dy="794" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="1654" pageHeight="1169" math="0" shadow="0">
      <root>
        <mxCell id="0" />
        <mxCell id="1" parent="0" />
        <!-- Contenedores / Zonas (Swimlanes / Groups) -->
        <!-- Nodos de infraestructura con iconos y estilos estándar -->
        <!-- Conexiones y flujos con etiquetas de protocolo y puerto -->
      </root>
    </mxGraphModel>
  </diagram>
</mxfile>
```

## Entregables de un Proyecto de Diagramado:
1. **Archivo `.drawio`**: Archivo directamente editable en Draw.io / diagrams.net Desktop o Web.
2. **Memoria Técnica (`especificaciones.md`)**:
   - Resumen ejecutivo del diseño.
   - Tabla de direccionamiento IP y segmentación de subredes/VLANs.
   - Matriz de flujos de tráfico y puertos (origen, destino, protocolo, justificación).
   - Consideraciones de alta disponibilidad (HA) y tolerancia a fallos.
