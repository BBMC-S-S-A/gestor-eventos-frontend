import { Component } from 'react';

/* Red de seguridad por bloque de la landing pública (y del embed): si un
   bloque o un elemento del lienzo lanza al pintarse —datos guardados raros,
   un tipo que ya no existe…—, se omite ese bloque y se registra en consola,
   en vez de que el ErrorBoundary global de App se lleve la página entera. */
export default class BloqueSeguro extends Component {
  constructor(props) {
    super(props);
    this.state = { roto: false };
  }

  static getDerivedStateFromError() {
    return { roto: true };
  }

  componentDidCatch(error, info) {
    console.error(`[BloqueSeguro] se omite el bloque «${this.props.nombre || '?'}»:`, error, info?.componentStack);
  }

  render() {
    return this.state.roto ? null : this.props.children;
  }
}
