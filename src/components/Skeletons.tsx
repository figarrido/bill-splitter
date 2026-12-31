import BillHeader, { Wordmark } from '@/components/BillHeader';
import { Block, Bubbles, FoamCard } from '@/components/Foam';
import HomeHeader from '@/components/HomeHeader';
import { cn } from '@/lib/utils';

/*
 * The shape of each page, with its heights: change one with its page.
 * Hide them from screen readers, which hear one "Cargando" instead.
 */

/** The organizer's list on the home page. */
export function BillListSkeleton() {
  return (
    <div className="foam mt-8">
      <Block className="mb-4.5 w-32" h={19} y={0.6} />
      <FoamCard bubbles={14}>
        {['w-1/2', 'w-3/5', 'w-2/5'].map((width, i) => (
          <div key={width} className="space-y-2 px-4 py-3">
            <Block className={width} h={18} y={0.7 + i * 0.1} />
            <Block className="w-1/4" h={14} y={0.72 + i * 0.1} />
          </div>
        ))}
      </FoamCard>
    </div>
  );
}

export function HomeSkeleton() {
  return (
    <div className="foam relative mx-auto w-full max-w-content px-4 pt-6">
      <HomeHeader />
      <div className="mt-6">
        <Block className="w-44" h={20} y={0.4} />
        <Block className="mt-2 rounded-lg" h={48} y={0.45} />
        <Block className="mt-4 rounded-lg" h={48} y={0.52} />
      </div>
      <BillListSkeleton />
    </div>
  );
}

/** The view link, as its organizer sees it: the names and the receipt. Only they come to it from inside the app. */
export function ViewSkeleton() {
  return (
    <div className="foam relative mx-auto min-h-dvh w-full max-w-content px-4 pt-4">
      <BillHeader logo={<div className="min-w-0"><Wordmark /></div>}><Block className="ml-auto w-12 shrink-0" h={20} y={0.03} /></BillHeader>
      <div className="mt-4 mb-4 flex flex-wrap gap-2">
        {['w-19', 'w-17', 'w-19', 'w-15', 'w-21', 'w-15'].map((width, i) => (
          // eslint-disable-next-line react/no-array-index-key -- a fixed list
          <Block key={i} className={`${width} rounded-full`} h={48} y={0.12 + (i > 3 ? 0.07 : 0)} />
        ))}
      </div>
      <FoamCard bubbles={30} className="p-4 pb-8" from={7}>
        <Block className="mx-auto mt-2.5 w-3/5" h={24} y={0.28} />
        <Block className="mx-auto mt-2.5 mb-5 w-2/5" h={14} y={0.32} />
        <div className="space-y-1 border-t border-dashed border-input py-2">
          {['w-3/5', 'w-2/5', 'w-1/3', 'w-3/5', 'w-1/2', 'w-1/2', 'w-1/4', 'w-1/2'].map((width, i) => (
            // eslint-disable-next-line react/no-array-index-key -- a fixed list
            <div key={i} className="space-y-1.5 py-2">
              <div className="flex justify-between">
                <Block className={width} h={15} y={0.38 + i * 0.06} />
                <Block className="w-16" h={15} y={0.38 + i * 0.06} />
              </div>
              <Block className="w-1/4" h={13} y={0.4 + i * 0.06} />
            </div>
          ))}
        </div>
      </FoamCard>
      <BarSkeleton className="flex max-w-content items-center"><div className="h-4 w-56 rounded-sm bg-muted-foreground" /></BarSkeleton>
    </div>
  );
}

/** The bottom bar: it stays ink. */
function BarSkeleton({ className, children }: { className: string; children: React.ReactNode }) {
  return (
    <div className="foam-paper fixed inset-x-0 bottom-0 bg-foreground pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
      <div className={cn('mx-auto h-13 px-4', className)}>{children}</div>
    </div>
  );
}

/** The edit screen as it opens, with some items: a new bill, still empty, waits with the glass. */
export function EditSkeleton() {
  return (
    <div className="foam relative mx-auto min-h-dvh w-full max-w-edit px-4 pt-2">
      <Bubbles count={14} />
      <div className="relative">
        <div className="flex h-11 items-center justify-between">
          <Block className="w-18" h={20} y={0} />
          <Block className="w-32" h={20} y={0} />
        </div>
        <div className="flex h-12 items-center"><Block className="w-3/5" h={27} y={0.06} /></div>
        <div className="mt-2 flex gap-2">
          <Block className="w-26 rounded-full" h={48} y={0.13} />
          <Block className="w-38 rounded-full" h={48} y={0.13} />
        </div>
        <Block className="mt-6 w-36" h={25} y={0.2} />
        <div className="mt-3 flex flex-wrap gap-2">
          {['w-24', 'w-27', 'w-22', 'w-28', 'w-23'].map((width) => <Block key={width} className={`${width} rounded-full`} h={48} y={0.28} />)}
        </div>
        <div className="mt-2 flex gap-2">
          <Block className="flex-1 rounded-lg" h={48} y={0.38} />
          <Block className="w-24 rounded-lg" h={48} y={0.38} />
        </div>
        <Block className="mt-8 mb-3.5 w-20" h={19} y={0.47} />
        <FoamCard bubbles={30} className="px-2">
          {['w-3/5', 'w-1/2', 'w-2/5', 'w-3/4', 'w-3/5', 'w-1/2', 'w-2/5', 'w-3/5'].map((width, i) => (
            // eslint-disable-next-line react/no-array-index-key -- a fixed list
            <div key={i} className="flex h-14 items-center gap-2">
              <div className="flex-1"><Block className={width} h={20} y={0.5 + i * 0.06} /></div>
              <Block className="w-18" h={20} y={0.5 + i * 0.06} />
              <Block className="w-11" h={20} y={0.5 + i * 0.06} />
            </div>
          ))}
        </FoamCard>
      </div>
      <BarSkeleton className="max-w-edit space-y-2 pt-0.5">
        <div className="h-3.5 w-12 rounded-sm bg-muted-foreground" />
        <div className="h-6 w-32 rounded-sm bg-muted-foreground" />
      </BarSkeleton>
    </div>
  );
}
