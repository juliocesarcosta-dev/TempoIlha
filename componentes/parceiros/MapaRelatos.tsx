'use client';

import { useEffect, useRef, useState } from 'react';
import type { LayerGroup, Map as MapaLeaflet } from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Relato, ROTULOS_RELATO, TipoRelato } from '@/interfaces/Relatos';
import { FUSO_ILHA } from '@/utils/utilidades';

// Tons de azulejo: mais escuro = mais grave (alagada > intransitável > água já baixou)
export const CORES_RELATO: Record<TipoRelato, string> = {
    alagamento: "#11285c",
    rua_intransitavel: "#5a76bf",
    agua_baixou: "#9aa1ae",
};

const CENTRO = { lat: -2.55, lng: -44.2 };

const escapar = (t: string) => t.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

/** Mapa da ilha com um círculo por relato (Leaflet + OpenStreetMap). Confirmados aparecem maiores. */
export default function MapaRelatos({ relatos }: { relatos: Relato[] }) {
    const elemento = useRef<HTMLDivElement>(null);
    const mapa = useRef<MapaLeaflet | null>(null);
    const camada = useRef<LayerGroup | null>(null);
    const leaflet = useRef<typeof import('leaflet') | null>(null);
    // O Leaflet carrega depois da primeira renderização; os relatos podem chegar antes ou depois dele
    const [pronto, setPronto] = useState(false);

    // Cria o mapa uma vez (o Leaflet só roda no navegador)
    useEffect(() => {
        let cancelado = false;
        import('leaflet').then(L => {
            if (cancelado || !elemento.current || mapa.current) return;
            leaflet.current = L;
            mapa.current = L.map(elemento.current, { scrollWheelZoom: false }).setView(CENTRO, 11);
            L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
                maxZoom: 18,
                attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">colaboradores do OpenStreetMap</a>',
            }).addTo(mapa.current);
            camada.current = L.layerGroup().addTo(mapa.current);
            setPronto(true);
        });
        return () => {
            cancelado = true;
            mapa.current?.remove();
            mapa.current = null;
        };
    }, []);

    // Desenha um círculo por relato sempre que o mapa fica pronto ou os relatos (ou o filtro) mudam
    useEffect(() => {
        const L = leaflet.current;
        if (!pronto || !L || !camada.current || !mapa.current) return;
        camada.current.clearLayers();
        for (const r of relatos) {
            const hora = new Date(r.criadoEm).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', timeZone: FUSO_ILHA });
            L.circleMarker([r.latitude, r.longitude], {
                radius: r.situacao === "confirmado" ? 10 : 7,
                color: "#ffffff",
                weight: 2,
                fillColor: CORES_RELATO[r.tipo],
                fillOpacity: 0.9,
            })
                .bindPopup(`<strong>${ROTULOS_RELATO[r.tipo]}</strong><br>${escapar(r.bairro)}${r.ponto ? ` · ${escapar(r.ponto)}` : ""}<br>${hora} · ${r.confirmacoes} confirmação(ões), ${r.contestacoes} contestação(ões)`)
                .addTo(camada.current);
        }
        if (relatos.length) {
            mapa.current.fitBounds(L.latLngBounds(relatos.map(r => [r.latitude, r.longitude] as [number, number])).pad(0.3), { maxZoom: 14 });
        }
    }, [relatos, pronto]);

    return (
        <div
            ref={elemento}
            role="region"
            aria-label="Mapa dos relatos de alagamento"
            className="relative z-0 h-[420px] w-full overflow-hidden rounded-2xl border border-linha bg-cal-2 md:h-[520px]"
        />
    );
}
