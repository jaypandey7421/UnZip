export default function Footer() {
    return (
        <footer className="w-full py-12 bg-surface border-t border-outline-variant">
            <div className="max-w-[1280px] mx-auto px-5 md:px-16 flex flex-col md:flex-row justify-between items-center gap-6">
                <div className="font-headline text-headline-sm text-primary mb-4 md:mb-0">
                    UnZip
                </div>
                <div className="flex gap-6 mb-4 md:mb-0">
                    <a className="font-body text-body-md text-secondary hover:text-primary transition-colors" href="#">
                        Privacy
                    </a>
                    <a className="font-body text-body-md text-secondary hover:text-primary transition-colors" href="#">
                        Terms
                    </a>
                    <a className="font-body text-body-md text-secondary hover:text-primary transition-colors" href="#">
                        Archive
                    </a>
                    <a className="font-body text-body-md text-secondary hover:text-primary transition-colors" href="#">
                        RSS
                    </a>
                </div>
                <div className="font-body text-body-md text-secondary text-sm">
                    © 2026 UnZip. Designed for the focused mind.
                </div>
            </div>
        </footer>
    )
}