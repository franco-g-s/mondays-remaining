// Draws the lock screen date line in SF Pro (the system font), the way iOS sets it, as a
// transparent PNG the width of the screen. Used by scripts/phone.ts; needs macOS.
//   swift scripts/phone/date-line.swift "<text>" <out.png> <width> <height> <baseline> <size> <grey 0-1>
import AppKit

let a = CommandLine.arguments
guard a.count == 8, let w = Int(a[3]), let h = Int(a[4]), let baseline = Double(a[5]),
      let size = Double(a[6]), let grey = Double(a[7]) else {
  FileHandle.standardError.write("usage: date-line.swift text out.png width height baseline size grey\n".data(using: .utf8)!)
  exit(2)
}
let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: w, pixelsHigh: h, bitsPerSample: 8,
                           samplesPerPixel: 4, hasAlpha: true, isPlanar: false,
                           colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
NSGraphicsContext.saveGraphicsState()
NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep)
let text = NSAttributedString(string: a[1], attributes: [
  .font: NSFont.systemFont(ofSize: size, weight: .semibold),
  .foregroundColor: NSColor(deviceWhite: grey, alpha: 1),
])
let width = text.size().width
// AppKit's origin is bottom left; baseline is measured from the top.
text.draw(at: NSPoint(x: (Double(w) - width) / 2, y: Double(h) - baseline + NSFont.systemFont(ofSize: size, weight: .semibold).descender))
NSGraphicsContext.restoreGraphicsState()
try! rep.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: a[2]))
