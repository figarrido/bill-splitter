import { Block, Bubbles, FoamCard } from '@/components/Foam';
import HomeHeader from '@/components/HomeHeader';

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

/** The view link: the bill's name, the links, and a card for each participant. */
export function ViewSkeleton() {
  return (
    <div className="foam relative mx-auto w-full max-w-content px-4 pt-6">
      <Block className="w-3/5" h={27} y={0} />
      <Block className="mt-2 w-24" h={16} y={0.03} />
      <div className="mt-2.5 mb-4 flex items-center gap-4">
        <Block className="w-11" h={20} y={0.08} />
        <Block className="w-12" h={20} y={0.08} />
        <Block className="w-36 rounded-lg" h={48} y={0.08} />
      </div>
      <div className="space-y-4">
        {['w-1/4', 'w-1/3', 'w-1/5', 'w-1/4', 'w-1/3'].map((width, i) => (
          // eslint-disable-next-line react/no-array-index-key -- a fixed list
          <FoamCard key={i} bubbles={10} className="h-36 p-4" from={i * 11}>
            <Block className={width} h={18} y={0.2 + i * 0.18} />
            {['w-20', 'w-16', 'w-24'].map((amount, row) => (
              <div key={amount} className="mt-3 flex justify-between">
                <Block className="w-1/4" h={15} y={0.24 + i * 0.18 + row * 0.03} />
                <Block className={amount} h={15} y={0.24 + i * 0.18 + row * 0.03} />
              </div>
            ))}
          </FoamCard>
        ))}
      </div>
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
      <div className="foam-paper fixed inset-x-0 bottom-0 bg-foreground pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
        <div className="mx-auto h-13 max-w-edit space-y-2 px-4 pt-0.5">
          <div className="h-3.5 w-12 rounded-sm bg-muted-foreground" />
          <div className="h-6 w-32 rounded-sm bg-muted-foreground" />
        </div>
      </div>
    </div>
  );
}
