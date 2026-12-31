/** Some browsers still offer 3D without a graphics chip, and drawing it on the processor would freeze the page. */
export function drawnBySoftware(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  let name = String(gl.getParameter(gl.RENDERER));
  if (/^webkit webgl$/i.test(name)) { const info = gl.getExtension('WEBGL_debug_renderer_info'); if (info) name = String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)); }
  return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(name);
}
